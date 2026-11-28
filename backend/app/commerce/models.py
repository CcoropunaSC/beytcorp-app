"""Planes, tenencias, suscripciones y pagos (esquema `commerce`, BC-05 a BC-15).

Trasladado del módulo `platform` de ferrexie y generalizado: cada plan pertenece a un SaaS, sus
ciclos de cobro son configurables. Los límites de cada plan los define cada SaaS según el
código del plan (`contracts/integration.md`).
"""

from datetime import date, datetime
from decimal import Decimal
from enum import StrEnum
from uuid import UUID

from sqlalchemy import (
    CHAR,
    BigInteger,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Numeric,
    SmallInteger,
    String,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.catalog.models import Product
from app.core.models import Base, TimestampMixin, UUIDPrimaryKeyMixin, pg_enum
from app.customers.models import Customer
from app.iam.models import User

# --- Planes (BC-05 a BC-08) ----------------------------------------------------------------


class BillingCycle(StrEnum):
    MONTHLY = "monthly"
    QUARTERLY = "quarterly"
    SEMIANNUAL = "semiannual"
    ANNUAL = "annual"

    @property
    def months(self) -> int:
        return {"monthly": 1, "quarterly": 3, "semiannual": 6, "annual": 12}[self.value]


CYCLE_ORDER = list(BillingCycle)


class Plan(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Nivel comercial de un SaaS. Configuración inmutable (BC-05, trg_plans_config_immutable)."""

    __tablename__ = "plans"
    __table_args__ = {"schema": "commerce"}

    product_id: Mapped[UUID] = mapped_column(ForeignKey(Product.id, ondelete="RESTRICT"))
    code: Mapped[str] = mapped_column(String(40))
    rank: Mapped[int] = mapped_column(SmallInteger)
    name: Mapped[str] = mapped_column(String(100))
    description: Mapped[str | None] = mapped_column(String(500))
    currency: Mapped[str] = mapped_column(CHAR(3), server_default="PEN")
    trial_days: Mapped[int] = mapped_column(SmallInteger, server_default="0")
    is_active: Mapped[bool] = mapped_column(server_default="true")
    is_public: Mapped[bool] = mapped_column(server_default="true")
    is_featured: Mapped[bool] = mapped_column(server_default="false")

    prices: Mapped[list["PlanPrice"]] = relationship(
        back_populates="plan", cascade="all, delete-orphan", passive_deletes=True, lazy="raise"
    )

    def price_for(self, cycle: BillingCycle) -> "PlanPrice | None":
        return next((p for p in self.prices if p.billing_cycle == cycle), None)

    def price_for_id(self, price_id: UUID | None) -> "PlanPrice | None":
        return next((p for p in self.prices if p.id == price_id), None)


class PlanPrice(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "plan_prices"
    __table_args__ = {"schema": "commerce"}

    plan_id: Mapped[UUID] = mapped_column(ForeignKey(Plan.id, ondelete="CASCADE"))
    billing_cycle: Mapped[BillingCycle] = mapped_column(
        pg_enum(BillingCycle, "billing_cycle", "commerce")
    )
    price: Mapped[Decimal] = mapped_column(Numeric(12, 2))

    plan: Mapped[Plan] = relationship(back_populates="prices", lazy="raise")

    @property
    def monthly_equivalent(self) -> Decimal:
        """Precio por mes: muestra el ahorro de pagar por adelantado."""
        return (self.price / self.billing_cycle.months).quantize(Decimal("0.01"))


# --- Tenencias y suscripciones (BC-09 a BC-14) ---------------------------------------------


class Tenancy(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Instancia de un cliente en un SaaS. Su id es el `tenant_id` en ese SaaS (BC-09)."""

    __tablename__ = "tenancies"
    __table_args__ = {"schema": "commerce"}

    customer_id: Mapped[UUID] = mapped_column(ForeignKey(Customer.id, ondelete="RESTRICT"))
    product_id: Mapped[UUID] = mapped_column(ForeignKey(Product.id, ondelete="RESTRICT"))
    # BC-17: crece con cada cambio de licencia; el SaaS descarta versiones menores.
    license_version: Mapped[int] = mapped_column(BigInteger, server_default="1")
    provisioned_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class SubscriptionStatus(StrEnum):
    ACTIVE = "active"
    SCHEDULED = "scheduled"  # empieza al terminar el periodo actual (BC-13)
    REPLACED = "replaced"  # interrumpida por un upgrade inmediato (BC-12)
    EXPIRED = "expired"
    VOIDED = "voided"  # anulada por registro erróneo (BC-23); su pago deja de contar


class SubscriptionChange(StrEnum):
    NEW = "new"
    RENEWAL = "renewal"
    UPGRADE = "upgrade"
    DOWNGRADE = "downgrade"


class SubscriptionState(StrEnum):
    """Vigencia de una tenencia hoy, calculada por fecha (`app.commerce.access`)."""

    ACTIVE = "active"  # vigente y pagada
    TRIAL = "trial"  # vigente y de prueba
    GRACE = "grace"  # pagada y vencida, dentro del período de gracia: mantiene el acceso
    NONE = "none"  # sin acceso (vencida tras la gracia, o sin suscripción)


class Subscription(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "subscriptions"
    __table_args__ = (
        ForeignKeyConstraint(
            ["tenancy_id", "customer_id"],
            ["commerce.tenancies.id", "commerce.tenancies.customer_id"],
            name="subscriptions_tenancy_fk",
        ),
        ForeignKeyConstraint(
            ["plan_id", "product_id"],
            ["commerce.plans.id", "commerce.plans.product_id"],
            name="subscriptions_plan_fk",
        ),
        ForeignKeyConstraint(
            ["plan_price_id", "plan_id"],
            ["commerce.plan_prices.id", "commerce.plan_prices.plan_id"],
            name="subscriptions_price_fk",
        ),
        {"schema": "commerce"},
    )

    tenancy_id: Mapped[UUID]
    customer_id: Mapped[UUID]
    product_id: Mapped[UUID]
    plan_id: Mapped[UUID]
    # None solo en la prueba sin cobro (BC-14).
    plan_price_id: Mapped[UUID | None]
    is_trial: Mapped[bool] = mapped_column(server_default="false")
    status: Mapped[SubscriptionStatus] = mapped_column(
        pg_enum(SubscriptionStatus, "subscription_status", "commerce")
    )
    change_type: Mapped[SubscriptionChange] = mapped_column(
        pg_enum(SubscriptionChange, "subscription_change", "commerce"),
        server_default=SubscriptionChange.NEW,
    )
    starts_on: Mapped[date]
    ends_on: Mapped[date]
    currency: Mapped[str] = mapped_column(CHAR(3))
    # Cobro del periodo: amount_due = price - credit_applied (CHECK en la base).
    price: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    credit_applied: Mapped[Decimal] = mapped_column(Numeric(12, 2), server_default="0")
    amount_due: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    previous_subscription_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("commerce.subscriptions.id", ondelete="RESTRICT")
    )
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    cancel_reason: Mapped[str | None] = mapped_column(String(255))


# --- Pagos (BC-15) -------------------------------------------------------------------------


class PaymentMethod(StrEnum):
    CASH = "cash"
    BANK_TRANSFER = "bank_transfer"
    DEPOSIT = "deposit"
    CARD = "card"
    YAPE = "yape"
    PLIN = "plin"
    OTHER = "other"


class PaymentSource(StrEnum):
    MANUAL = "manual"  # registrado por el owner
    GATEWAY = "gateway"  # confirmado por una pasarela (preparado, sin integrar aún)


class Payment(UUIDPrimaryKeyMixin, Base):
    """Pago confirmado de una suscripción con cobro (BC-15). Solo INSERT."""

    __tablename__ = "payments"
    __table_args__ = (
        ForeignKeyConstraint(
            ["subscription_id", "customer_id"],
            ["commerce.subscriptions.id", "commerce.subscriptions.customer_id"],
            name="payments_subscription_fk",
        ),
        {"schema": "commerce"},
    )

    subscription_id: Mapped[UUID]
    customer_id: Mapped[UUID]
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    currency: Mapped[str] = mapped_column(CHAR(3))
    method: Mapped[PaymentMethod] = mapped_column(
        pg_enum(PaymentMethod, "payment_method", "commerce")
    )
    reference: Mapped[str | None] = mapped_column(String(100))
    paid_on: Mapped[date]
    comment: Mapped[str | None] = mapped_column(String(500))
    source: Mapped[PaymentSource] = mapped_column(
        pg_enum(PaymentSource, "payment_source", "commerce")
    )
    gateway_provider: Mapped[str | None] = mapped_column(String(30))
    gateway_reference: Mapped[str | None] = mapped_column(String(100))
    recorded_by: Mapped[UUID | None] = mapped_column(ForeignKey(User.id, ondelete="RESTRICT"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
