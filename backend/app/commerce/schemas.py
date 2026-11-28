"""Schemas de planes, tenencias, suscripciones y pagos.

Los montos se serializan como texto decimal ("49.90"): el cliente no los convierte a float.
Los límites de tamaño repiten los de la base para responder 422 antes de llegar a ella.
"""

from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Self
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

from app.commerce.models import (
    BillingCycle,
    PaymentMethod,
    PaymentSource,
    SubscriptionChange,
    SubscriptionState,
    SubscriptionStatus,
)
from app.customers.models import TaxIdType
from app.shared.schemas import PatchModel

Code = Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^[a-z][a-z0-9_]{1,39}$")]
PlanName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
Description = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
Price = Annotated[Decimal, Field(gt=0, max_digits=12, decimal_places=2)]
Reason = Annotated[str, StringConstraints(strip_whitespace=True, min_length=5, max_length=255)]
Comment = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
Reference = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
Currency = Annotated[str, StringConstraints(pattern=r"^(PEN|USD)$")]

# --- Planes (BC-05, BC-06, BC-08) ----------------------------------------------------------------


class PriceInput(BaseModel):
    billing_cycle: BillingCycle
    price: Price


class PlanCreate(BaseModel):
    """Configuración inmutable salvo nombre, descripción, activo, público y destacado (BC-05)."""

    product_id: UUID
    code: Code = Field(description="Identificador estable en snake_case, único en el SaaS")
    rank: int = Field(ge=1, le=1000, description="Orden comercial: mayor = plan superior")
    name: PlanName
    description: Description | None = None
    currency: Currency = "PEN"
    trial_days: int = Field(default=0, ge=0, le=90, description="0 = sin prueba")
    is_public: bool = True
    is_featured: bool = False
    prices: list[PriceInput] = Field(min_length=1, max_length=4)

    @model_validator(mode="after")
    def _unique_items(self) -> Self:
        cycles = [p.billing_cycle for p in self.prices]
        if len(set(cycles)) != len(cycles):
            raise ValueError("Cada ciclo de cobro va una sola vez")
        return self


class PlanUpdate(PatchModel):
    model_config = ConfigDict(extra="forbid")
    clearable = frozenset({"description"})

    name: PlanName | None = None
    description: Description | None = None
    is_active: bool | None = None
    is_public: bool | None = None
    is_featured: bool | None = None


class PlanPricesUpdate(BaseModel):
    """Nuevos precios de ciclos que el plan ya vende (política §9). Un periodo ya registrado
    conserva su precio; las renovaciones usan el vigente."""

    model_config = ConfigDict(extra="forbid")

    prices: list[PriceInput] = Field(min_length=1, max_length=4)


class PlanPriceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    billing_cycle: BillingCycle
    price: Decimal
    monthly_equivalent: Decimal


class PlanResponse(BaseModel):
    id: UUID
    product_id: UUID
    code: str
    rank: int
    name: str
    description: str | None
    currency: str
    trial_days: int
    is_active: bool
    is_public: bool
    is_featured: bool
    prices: list[PlanPriceResponse] = Field(description="Ordenados de mensual a anual")
    tenancy_count: int = Field(description="Tenencias con alguna suscripción a este plan")
    created_at: datetime
    updated_at: datetime


# --- Pagos (BC-15) -------------------------------------------------------------------------


class PaymentDeclaration(BaseModel):
    """Pago recibido por un medio externo. El monto lo pone el sistema: el de la suscripción."""

    method: PaymentMethod
    paid_on: date = Field(description="Fecha en que se recibió el pago; no puede ser futura")
    reference: Reference | None = Field(default=None, description="N.º de operación o voucher")
    comment: Comment | None = None


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    subscription_id: UUID
    amount: Decimal
    currency: str
    method: PaymentMethod
    paid_on: date
    reference: str | None
    comment: str | None
    source: PaymentSource
    created_at: datetime


class PaymentListItem(PaymentResponse):
    customer_id: UUID
    customer_name: str
    product_name: str
    plan_name: str
    voided: bool = Field(
        default=False, description="Su periodo se anuló (BC-23): no cuenta como cobrado"
    )
    void_reason: str | None = None


# --- Tenencias y suscripciones (BC-09 a BC-14) ---------------------------------------------


class TenancyCreate(BaseModel):
    """Alta de la suscripción. El periodo empieza el día del alta (hoy, hora de Lima): no se elige
    fecha de inicio, ni pasada ni futura (BC-22)."""

    model_config = ConfigDict(extra="forbid")

    customer_id: UUID
    plan_id: UUID = Field(description="Plan activo del SaaS a contratar")
    billing_cycle: BillingCycle | None = Field(
        default=None, description="Sin ciclo empieza la prueba del plan (BC-14)"
    )
    payment: PaymentDeclaration | None = Field(
        default=None, description="Obligatorio si hay ciclo; no se usa en la prueba"
    )

    @model_validator(mode="after")
    def _payment_matches_cycle(self) -> Self:
        if (self.billing_cycle is None) != (self.payment is None):
            raise ValueError("Indica ciclo y pago juntos (o ninguno para la prueba)")
        return self


class SubscriptionResponse(BaseModel):
    id: UUID
    plan_id: UUID
    plan_code: str
    plan_name: str
    billing_cycle: BillingCycle | None = Field(description="null en la prueba")
    is_trial: bool
    status: SubscriptionStatus
    change_type: SubscriptionChange
    starts_on: date
    ends_on: date
    currency: str
    price: Decimal
    credit_applied: Decimal
    amount_due: Decimal
    previous_subscription_id: UUID | None
    ended_at: datetime | None
    cancel_reason: str | None
    payment: PaymentResponse | None
    voidable: bool = Field(
        default=False,
        description="Es el último periodo y está dentro del plazo de anulación (BC-23)",
    )
    voidable_until: date | None = Field(
        default=None, description="Último día en que se puede anular (solo consola)"
    )


class TenancyResponse(BaseModel):
    id: UUID = Field(description="Es el tenant_id en el SaaS")
    customer_id: UUID
    customer_name: str
    customer_tax_id: str
    product_id: UUID
    product_code: str
    product_name: str
    app_url: str | None
    state: SubscriptionState
    access_until: date | None
    license_version: int
    provisioned_at: datetime | None
    created_at: datetime
    subscription: SubscriptionResponse | None = Field(description="Suscripción activa")
    scheduled: SubscriptionResponse | None = Field(description="Cambio o renovación programada")


class TenancyListItem(BaseModel):
    id: UUID
    customer_id: UUID
    customer_name: str
    customer_tax_id: str
    product_id: UUID
    product_name: str
    state: SubscriptionState
    plan_name: str | None
    billing_cycle: BillingCycle | None
    is_trial: bool | None
    ends_on: date | None
    created_at: datetime


class SubscriptionChangeRequest(BaseModel):
    """Subir o bajar de plan en el mismo SaaS. La subida de un periodo pagado vigente conserva
    el ciclo; en los demás casos (prueba, gracia, bajada) se puede elegir."""

    plan_id: UUID
    billing_cycle: BillingCycle | None = Field(default=None, description="Por defecto, el actual")
    payment: PaymentDeclaration


class SubscriptionRenewRequest(BaseModel):
    """Renovar con el mismo plan. `plan_id` solo se indica si no hay un periodo anterior (todos
    anulados); otro plan se rechaza (usa subir o bajar de plan)."""

    plan_id: UUID | None = Field(default=None, description="Por defecto, el plan actual")
    billing_cycle: BillingCycle | None = Field(default=None, description="Por defecto, el actual")
    payment: PaymentDeclaration


class SubscriptionVoidRequest(BaseModel):
    reason: Reason


class ChangePreview(BaseModel):
    """Lo que ocurriría al cambiar de plan o renovar, sin aplicarlo."""

    change_type: SubscriptionChange
    plan_id: UUID
    plan_name: str
    billing_cycle: BillingCycle
    starts_on: date = Field(description="Hoy si es upgrade; el día siguiente al fin si no")
    ends_on: date
    currency: str
    price: Decimal
    credit_applied: Decimal = Field(description="Valor no consumido del periodo actual")
    amount_due: Decimal


class CustomerTaxInfo(BaseModel):
    tax_id_type: TaxIdType
    tax_id: str
