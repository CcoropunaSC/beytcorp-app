"""Endpoints comerciales del staff: planes, tenencias y suscripciones, y pagos."""

from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.audit.service import Actor
from app.catalog.models import Product
from app.commerce import plan_service, subscription_service, tenancy_service
from app.commerce.models import (
    BillingCycle,
    Payment,
    PaymentSource,
    Plan,
    Subscription,
    SubscriptionState,
    SubscriptionStatus,
)
from app.commerce.repository import TENANCY_SORT, TenancyFilters
from app.commerce.schemas import (
    ChangePreview,
    PaymentListItem,
    PlanCreate,
    PlanPricesUpdate,
    PlanResponse,
    PlanUpdate,
    SubscriptionChangeRequest,
    SubscriptionRenewRequest,
    SubscriptionResponse,
    SubscriptionVoidRequest,
    TenancyCreate,
    TenancyListItem,
    TenancyResponse,
)
from app.core.database import get_staff_session
from app.customers.models import Customer
from app.iam.dependencies import staff_actor, staff_idempotent
from app.iam.permissions import Access, Module
from app.shared.clock import Clock, get_clock
from app.shared.pagination import OffsetPage, PageQuery, SortSpec, page_query, paginate_offset

StaffSession = Annotated[AsyncSession, Depends(get_staff_session, scope="function")]
Clk = Annotated[Clock, Depends(get_clock)]
_ERRORS: dict[int | str, dict[str, Any]] = {
    401: {"description": "Sin sesión"},
    403: {"description": "Sin permiso"},
}

# --- Planes (BC-05 a BC-08) ----------------------------------------------------------------

plans_router = APIRouter(prefix="/admin/plans", tags=["admin-plans"])
PlanViewer = Annotated[Actor, Depends(staff_actor(Module.PLANS, Access.VIEW))]
PlanEditor = Annotated[Actor, Depends(staff_actor(Module.PLANS, Access.EDIT))]


@plans_router.get("", responses=_ERRORS)
async def list_plans(
    _: PlanViewer,
    session: StaffSession,
    product_id: UUID | None = None,
    is_active: bool | None = None,
) -> list[PlanResponse]:
    return await plan_service.list_plans(session, product_id, is_active)


@plans_router.post("", status_code=status.HTTP_201_CREATED, responses=_ERRORS)
@staff_idempotent()
async def create_plan(actor: PlanEditor, session: StaffSession, body: PlanCreate) -> PlanResponse:
    """Plan con sus precios y el valor de cada feature del SaaS; respeta el orden comercial."""
    return await plan_service.create_plan(session, actor, body)


@plans_router.get("/{plan_id}", responses=_ERRORS)
async def get_plan(_: PlanViewer, session: StaffSession, plan_id: UUID) -> PlanResponse:
    return await plan_service.get_plan(session, plan_id)


@plans_router.patch("/{plan_id}", responses=_ERRORS)
async def update_plan(
    actor: PlanEditor, session: StaffSession, plan_id: UUID, body: PlanUpdate
) -> PlanResponse:
    """Solo nombre, descripción, activo, público y destacado (BC-05)."""
    return await plan_service.update_plan(session, actor, plan_id, body)


@plans_router.put("/{plan_id}/prices", responses=_ERRORS)
async def update_plan_prices(
    actor: PlanEditor, session: StaffSession, plan_id: UUID, body: PlanPricesUpdate
) -> PlanResponse:
    """Nuevo precio de cada ciclo (política §9): los periodos ya registrados conservan el suyo y
    las renovaciones usan el vigente. Se valida el orden comercial (BC-08)."""
    return await plan_service.update_prices(session, actor, plan_id, body)


@plans_router.delete(
    "/{plan_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={**_ERRORS, 409: {"description": "El plan ya se usó"}},
)
async def delete_plan(actor: PlanEditor, session: StaffSession, plan_id: UUID) -> Response:
    await plan_service.delete_plan(session, actor, plan_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --- Tenencias y suscripciones (BC-09 a BC-14) ---------------------------------------------

tenancies_router = APIRouter(prefix="/admin/tenancies", tags=["admin-tenancies"])
SubViewer = Annotated[Actor, Depends(staff_actor(Module.SUBSCRIPTIONS, Access.VIEW))]
SubEditor = Annotated[Actor, Depends(staff_actor(Module.SUBSCRIPTIONS, Access.EDIT))]


@tenancies_router.get("", responses=_ERRORS)
async def list_tenancies(
    _: SubViewer,
    session: StaffSession,
    clock: Clk,
    params: Annotated[PageQuery, Depends(page_query(TENANCY_SORT))],
    customer_id: UUID | None = None,
    product_id: UUID | None = None,
    state: Annotated[SubscriptionState | None, Query(description="Vigencia hoy")] = None,
    search: Annotated[str | None, Query(min_length=2, max_length=100)] = None,
) -> OffsetPage[TenancyListItem]:
    filters = TenancyFilters(
        today=clock.today(),
        customer_id=customer_id,
        product_id=product_id,
        state=state,
        search=search,
    )
    return await tenancy_service.list_tenancies(session, filters, params)


@tenancies_router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    responses={**_ERRORS, 409: {"description": "Ya existe o el plan no se puede contratar"}},
)
@staff_idempotent()
async def create_tenancy(
    actor: SubEditor, session: StaffSession, clock: Clk, body: TenancyCreate
) -> TenancyResponse:
    """Suscribe un cliente a un SaaS: crea la tenencia, su primera suscripción (pagada o de
    prueba) y aprovisiona el tenant en el SaaS con su primer admin."""
    return await tenancy_service.create_tenancy(session, actor, clock, body)


@tenancies_router.get("/{tenancy_id}", responses=_ERRORS)
async def get_tenancy(
    _: SubViewer, session: StaffSession, clock: Clk, tenancy_id: UUID
) -> TenancyResponse:
    return await tenancy_service.get_tenancy(session, tenancy_id, clock.today())


@tenancies_router.get("/{tenancy_id}/subscriptions", responses=_ERRORS)
async def list_subscriptions(
    _: SubViewer, session: StaffSession, clock: Clk, tenancy_id: UUID
) -> list[SubscriptionResponse]:
    """Historial de periodos, del más reciente al más antiguo."""
    return await subscription_service.list_history(session, tenancy_id, clock.today())


@tenancies_router.get("/{tenancy_id}/subscriptions/preview", responses=_ERRORS)
async def preview_subscription(
    _: SubViewer,
    session: StaffSession,
    clock: Clk,
    tenancy_id: UUID,
    operation: subscription_service.Operation = "renew",
    plan_id: UUID | None = None,
    billing_cycle: BillingCycle | None = None,
) -> ChangePreview:
    """Tipo de cambio, fechas, crédito y monto a cobrar de renovar, subir o bajar de plan, sin
    aplicarlo."""
    return await subscription_service.preview(
        session, clock, tenancy_id, operation=operation, plan_id=plan_id, cycle=billing_cycle
    )


@tenancies_router.post("/{tenancy_id}/subscriptions/change", responses=_ERRORS)
@staff_idempotent()
async def change_subscription(
    actor: SubEditor,
    session: StaffSession,
    clock: Clk,
    tenancy_id: UUID,
    body: SubscriptionChangeRequest,
) -> TenancyResponse:
    """Subir de plan (solo superiores): inmediato con prorrateo si el periodo pagado está vigente
    (BC-12), desde hoy si está en prueba (BC-14), o como renovación en gracia o suspendida."""
    return await subscription_service.change_plan(session, actor, clock, tenancy_id, body)


@tenancies_router.post("/{tenancy_id}/subscriptions/downgrade", responses=_ERRORS)
@staff_idempotent()
async def downgrade_subscription(
    actor: SubEditor,
    session: StaffSession,
    clock: Clk,
    tenancy_id: UUID,
    body: SubscriptionChangeRequest,
) -> TenancyResponse:
    """Bajar de plan (solo inferiores, BC-13): siempre en la renovación."""
    return await subscription_service.downgrade_plan(session, actor, clock, tenancy_id, body)


@tenancies_router.post("/{tenancy_id}/subscriptions/renew", responses=_ERRORS)
@staff_idempotent()
async def renew_subscription(
    actor: SubEditor,
    session: StaffSession,
    clock: Clk,
    tenancy_id: UUID,
    body: SubscriptionRenewRequest,
) -> TenancyResponse:
    """Renovar con el mismo plan (el ciclo se puede cambiar)."""
    return await subscription_service.renew(session, actor, clock, tenancy_id, body)


@tenancies_router.post(
    "/{tenancy_id}/subscriptions/void-last",
    responses={**_ERRORS, 409: {"description": "El último periodo ya se consumió"}},
)
@staff_idempotent()
async def void_last_period(
    actor: SubEditor,
    session: StaffSession,
    clock: Clk,
    tenancy_id: UUID,
    body: SubscriptionVoidRequest,
) -> TenancyResponse:
    """Anula el último periodo registrado por error, con su pago (BC-23). Solo si está vigente o
    por empezar; uno vencido, reemplazado o anterior no se anula (no hay devoluciones)."""
    return await subscription_service.void_last_period(
        session, actor, clock, tenancy_id, body.reason
    )


# --- Pagos confirmados (BC-15) -------------------------------------------------------------

payments_router = APIRouter(prefix="/admin/payments", tags=["admin-payments"])
PaymentViewer = Annotated[Actor, Depends(staff_actor(Module.PAYMENTS, Access.VIEW))]
PAYMENT_SORT = SortSpec(
    {"paid_on": Payment.paid_on, "amount": Payment.amount, "created_at": Payment.created_at},
    default="-paid_on",
    tiebreak=Payment.id,
)


@payments_router.get("", responses=_ERRORS)
async def list_payments(
    _: PaymentViewer,
    session: StaffSession,
    params: Annotated[PageQuery, Depends(page_query(PAYMENT_SORT))],
    customer_id: UUID | None = None,
    source: PaymentSource | None = None,
) -> OffsetPage[PaymentListItem]:
    return await list_payment_items(session, params, customer_id=customer_id, source=source)


async def list_payment_items(
    session: AsyncSession,
    params: PageQuery,
    *,
    customer_id: UUID | None = None,
    source: PaymentSource | None = None,
    include_voided: bool = True,
) -> OffsetPage[PaymentListItem]:
    """Pagos con cliente, SaaS y plan. Lo usa también el portal (RLS limita al cliente), sin los
    de periodos anulados (BC-23: la anulación solo la ve el owner)."""
    query = (
        select(
            Payment,
            Customer.legal_name,
            Customer.trade_name,
            Product.name,
            Plan.name,
            Subscription.status,
            Subscription.cancel_reason,
        )
        .join(Subscription, Subscription.id == Payment.subscription_id)
        .join(Customer, Customer.id == Payment.customer_id)
        .join(Product, Product.id == Subscription.product_id)
        .join(Plan, Plan.id == Subscription.plan_id)
    )
    if customer_id is not None:
        query = query.where(Payment.customer_id == customer_id)
    if source is not None:
        query = query.where(Payment.source == source)
    if not include_voided:
        query = query.where(Subscription.status != SubscriptionStatus.VOIDED)
    rows, total = await paginate_offset(session, query, PAYMENT_SORT, params)
    items = [
        PaymentListItem(
            id=p.id,
            subscription_id=p.subscription_id,
            amount=p.amount,
            currency=p.currency,
            method=p.method,
            paid_on=p.paid_on,
            reference=p.reference,
            comment=p.comment,
            source=p.source,
            created_at=p.created_at,
            customer_id=p.customer_id,
            customer_name=trade or legal,
            product_name=product,
            plan_name=plan,
            voided=status == SubscriptionStatus.VOIDED,
            void_reason=reason if status == SubscriptionStatus.VOIDED else None,
        )
        for p, legal, trade, product, plan, status, reason in rows
    ]
    return OffsetPage[PaymentListItem].of(items, total, params)
