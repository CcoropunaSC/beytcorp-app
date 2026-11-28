"""Tenencias: alta, consulta y listado (BC-09, BC-14).

Corre con la sesión del staff. Cada tenencia nace con su suscripción (pagada o de prueba) y su
pago si corresponde, en una transacción. La central no avisa al SaaS: el SaaS consulta la licencia
con su API key (`contracts/integration.md`) y crea el tenant con su id.
"""

from datetime import date
from decimal import Decimal
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.audit import service as audit
from app.audit.service import Actor
from app.catalog.models import Product, ProductStatus
from app.commerce import payments, repository
from app.commerce.access import access_until, state_of
from app.commerce.billing import period_end, trial_end
from app.commerce.models import (
    Plan,
    Subscription,
    SubscriptionChange,
    SubscriptionStatus,
    Tenancy,
)
from app.commerce.plan_service import get_active_plan
from app.commerce.repository import TenancyFilters
from app.commerce.schemas import (
    TenancyCreate,
    TenancyListItem,
    TenancyResponse,
)
from app.commerce.views import subscription_response
from app.core.errors import BusinessRuleViolation, ConflictError, NotFoundError
from app.customers.models import Customer
from app.integration.license import bump_license
from app.shared.clock import Clock
from app.shared.pagination import OffsetPage, PageQuery

ZERO = Decimal("0.00")
TENANCY_NOT_FOUND = "La suscripción del cliente a este SaaS no existe."


async def get_tenancy_or_404(
    session: AsyncSession, tenancy_id: UUID, *, for_update: bool = False
) -> Tenancy:
    tenancy = await repository.get_tenancy(session, tenancy_id, for_update=for_update)
    if tenancy is None:
        raise NotFoundError(TENANCY_NOT_FOUND)
    return tenancy


def _first_subscription(
    tenancy: Tenancy, plan: Plan, data: TenancyCreate, starts_on: date
) -> Subscription:
    """Periodo pagado del ciclo elegido, o prueba sin cobro (BC-14), desde el alta (BC-22)."""
    common: dict[str, Any] = {
        "tenancy_id": tenancy.id,
        "customer_id": tenancy.customer_id,
        "product_id": tenancy.product_id,
        "plan_id": plan.id,
        "status": SubscriptionStatus.ACTIVE,
        "change_type": SubscriptionChange.NEW,
        "starts_on": starts_on,
        "currency": plan.currency,
    }
    if data.billing_cycle is None:
        if plan.trial_days == 0:
            raise ConflictError("El plan no tiene periodo de prueba.", code="plan_without_trial")
        return Subscription(
            **common,
            is_trial=True,
            ends_on=trial_end(starts_on, plan.trial_days),
            price=ZERO,
            credit_applied=ZERO,
            amount_due=ZERO,
        )
    price = plan.price_for(data.billing_cycle)
    if price is None:
        raise ConflictError("El plan no se vende en ese ciclo de cobro.", code="cycle_not_offered")
    return Subscription(
        **common,
        plan_price_id=price.id,
        ends_on=period_end(starts_on, data.billing_cycle),
        price=price.price,
        credit_applied=0,
        amount_due=price.price,
    )


async def _contractable_customer(
    session: AsyncSession, customer_id: UUID, product: Product
) -> Customer:
    customer = await session.get(Customer, customer_id)
    if customer is None:
        raise NotFoundError("El cliente no existe.")
    if product.required_tax_id_type and customer.tax_id_type != product.required_tax_id_type:
        raise BusinessRuleViolation(
            "BC-09",
            f"{product.name} exige clientes con {product.required_tax_id_type.value.upper()}.",
        )
    return customer


async def create_tenancy(
    session: AsyncSession, actor: Actor, clock: Clock, data: TenancyCreate
) -> TenancyResponse:
    plan = await get_active_plan(session, data.plan_id)
    product = await session.get(Product, plan.product_id)
    assert product is not None  # noqa: S101 - FK
    if product.status == ProductStatus.RETIRED:
        raise ConflictError("El SaaS está retirado: ya no se contrata.", code="product_retired")
    customer = await _contractable_customer(session, data.customer_id, product)
    if await repository.tenancy_exists(session, customer.id, product.id):
        raise ConflictError(
            f"El cliente ya tiene una suscripción a {product.name}.", code="tenancy_exists"
        )
    tenancy = Tenancy(
        customer_id=customer.id,
        product_id=product.id,
    )
    session.add(tenancy)
    await session.flush()
    await session.refresh(tenancy)
    subscription = _first_subscription(tenancy, plan, data, clock.today())
    if subscription.ends_on < clock.today():
        raise ConflictError(
            "La suscripción no puede terminar antes de hoy.", code="subscription_already_expired"
        )
    session.add(subscription)
    await session.flush()
    if data.payment is not None:
        assert actor.user_id is not None  # noqa: S101 - solo el staff da de alta
        await payments.declare_manual(session, clock, subscription, data.payment, actor.user_id)
    await audit.record(
        session,
        actor,
        action="tenancy.created",
        entity_type="tenancy",
        entity_id=tenancy.id,
        customer_id=customer.id,
        after={
            "product": product.code,
            "plan_code": plan.code,
            "billing_cycle": data.billing_cycle.value if data.billing_cycle else None,
            "is_trial": subscription.is_trial,
            "starts_on": subscription.starts_on.isoformat(),
            "ends_on": subscription.ends_on.isoformat(),
            "amount_due": str(subscription.amount_due),
        },
    )
    return await get_tenancy(session, tenancy.id, clock.today())


async def import_tenancy(
    session: AsyncSession,
    actor: Actor,
    clock: Clock,
    tenant_id: UUID,
    data: TenancyCreate,
    recorded_by: UUID,
) -> TenancyResponse:
    """Registra un tenant que ya existe en el SaaS (creado antes de la central).

    La tenencia usa el mismo id del tenant. La versión de la licencia sube para que el SaaS
    reemplace su copia local en la próxima consulta.
    """
    if await session.get(Tenancy, tenant_id) is not None:
        raise ConflictError("Ese tenant ya está registrado.", code="tenancy_exists")
    plan = await get_active_plan(session, data.plan_id)
    product = await _product(session, plan)
    customer = await _contractable_customer(session, data.customer_id, product)
    if await repository.tenancy_exists(session, customer.id, plan.product_id):
        raise ConflictError(
            "El cliente ya tiene una suscripción a ese SaaS.", code="tenancy_exists"
        )
    tenancy = Tenancy(
        id=tenant_id,
        customer_id=customer.id,
        product_id=plan.product_id,
        provisioned_at=clock.now(),
    )
    session.add(tenancy)
    await session.flush()
    await session.refresh(tenancy)
    subscription = _first_subscription(tenancy, plan, data, clock.today())
    session.add(subscription)
    await session.flush()
    if data.payment is not None:
        await payments.declare_manual(session, clock, subscription, data.payment, recorded_by)
    await bump_license(session, tenancy)
    await audit.record(
        session,
        actor,
        action="tenancy.imported",
        entity_type="tenancy",
        entity_id=tenancy.id,
        customer_id=customer.id,
        after={
            "plan_code": plan.code,
            "starts_on": subscription.starts_on.isoformat(),
            "ends_on": subscription.ends_on.isoformat(),
            "amount_due": str(subscription.amount_due),
        },
    )
    return await get_tenancy(session, tenancy.id, clock.today())


async def _product(session: AsyncSession, plan: Plan) -> Product:
    product = await session.get(Product, plan.product_id)
    assert product is not None  # noqa: S101 - FK
    return product


async def get_tenancy(session: AsyncSession, tenancy_id: UUID, today: date) -> TenancyResponse:
    """Detalle con la suscripción activa y la programada. Sirve al staff y al portal
    (en el portal, RLS hace que otra organización reciba 404)."""
    tenancy = await get_tenancy_or_404(session, tenancy_id)
    customer = await session.get(Customer, tenancy.customer_id)
    product = await session.get(Product, tenancy.product_id)
    assert customer is not None and product is not None  # noqa: S101 - FK
    active = await repository.get_subscription(session, tenancy.id, SubscriptionStatus.ACTIVE)
    scheduled = await repository.get_subscription(session, tenancy.id, SubscriptionStatus.SCHEDULED)
    active_sub = active[0] if active else None
    return TenancyResponse(
        id=tenancy.id,
        customer_id=customer.id,
        customer_name=customer.display_name,
        customer_tax_id=customer.tax_id,
        product_id=product.id,
        product_code=product.code,
        product_name=product.name,
        app_url=product.app_url,
        state=state_of(active_sub, today),
        access_until=access_until(active_sub, scheduled[0] if scheduled else None, today),
        license_version=tenancy.license_version,
        provisioned_at=tenancy.provisioned_at,
        created_at=tenancy.created_at,
        subscription=subscription_response(*active) if active else None,
        scheduled=subscription_response(*scheduled) if scheduled else None,
    )


async def list_tenancies(
    session: AsyncSession, filters: TenancyFilters, params: PageQuery
) -> OffsetPage[TenancyListItem]:
    rows, total = await repository.list_tenancies(session, filters, params)
    items = []
    for tenancy, customer, product, subscription, plan, state in rows:
        price = plan.price_for_id(subscription.plan_price_id) if plan and subscription else None
        items.append(
            TenancyListItem(
                id=tenancy.id,
                customer_id=customer.id,
                customer_name=customer.display_name,
                customer_tax_id=customer.tax_id,
                product_id=product.id,
                product_name=product.name,
                state=state,
                plan_name=plan.name if plan else None,
                billing_cycle=price.billing_cycle if price else None,
                is_trial=subscription.is_trial if subscription else None,
                ends_on=subscription.ends_on if subscription else None,
                created_at=tenancy.created_at,
            )
        )
    return OffsetPage[TenancyListItem].of(items, total, params)
