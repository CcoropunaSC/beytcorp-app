"""Consultas de planes, tenencias, suscripciones y pagos.

Funciona con la sesión del staff (sin RLS) y con la del portal (RLS por cliente): en el portal
las tablas de un cliente solo devuelven sus filas.
"""

from dataclasses import dataclass
from datetime import date
from uuid import UUID

from sqlalchemy import Select, exists, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.catalog.models import Product
from app.commerce.access import active_subscription_join, has_access, subscription_state
from app.commerce.models import (
    Payment,
    Plan,
    PlanPrice,
    Subscription,
    SubscriptionState,
    SubscriptionStatus,
    Tenancy,
)
from app.customers.models import Customer
from app.shared.pagination import PageQuery, SortSpec, paginate_offset
from app.shared.search import contains_folded, folded

# --- Planes --------------------------------------------------------------------------------


def _plan_query() -> Select[Plan]:
    return select(Plan).options(selectinload(Plan.prices))


async def list_plans(
    session: AsyncSession,
    *,
    product_id: UUID | None = None,
    is_active: bool | None = None,
    public_only: bool = False,
) -> list[Plan]:
    query = _plan_query().order_by(Plan.product_id, Plan.rank)
    if product_id is not None:
        query = query.where(Plan.product_id == product_id)
    if is_active is not None:
        query = query.where(Plan.is_active.is_(is_active))
    if public_only:
        query = query.where(Plan.is_public, Plan.is_active)
    return list((await session.scalars(query)).all())


async def get_plan(
    session: AsyncSession, plan_id: UUID, *, for_update: bool = False
) -> Plan | None:
    query = _plan_query().where(Plan.id == plan_id)
    if for_update:
        query = query.with_for_update(of=Plan)
    return (await session.scalars(query)).one_or_none()


async def plan_code_exists(session: AsyncSession, product_id: UUID, code: str) -> bool:
    query = select(exists().where(Plan.product_id == product_id, Plan.code == code))
    return bool(await session.scalar(query))


async def plan_rank_exists(session: AsyncSession, product_id: UUID, rank: int) -> bool:
    query = select(exists().where(Plan.product_id == product_id, Plan.rank == rank))
    return bool(await session.scalar(query))


async def get_neighbors(
    session: AsyncSession, product_id: UUID, rank: int
) -> tuple[Plan | None, Plan | None]:
    """Planes del mismo SaaS con el rank inmediato inferior y superior (BC-08)."""
    base = _plan_query().where(Plan.product_id == product_id)
    lower = await session.scalars(base.where(Plan.rank < rank).order_by(Plan.rank.desc()).limit(1))
    upper = await session.scalars(base.where(Plan.rank > rank).order_by(Plan.rank).limit(1))
    return lower.one_or_none(), upper.one_or_none()


async def plan_in_use(session: AsyncSession, plan_id: UUID) -> bool:
    return bool(await session.scalar(select(exists().where(Subscription.plan_id == plan_id))))


async def count_tenancies_by_plan(session: AsyncSession, plan_ids: list[UUID]) -> dict[UUID, int]:
    """Tenencias con alguna suscripción a cada plan."""
    if not plan_ids:
        return {}
    rows = await session.execute(
        select(Subscription.plan_id, func.count(func.distinct(Subscription.tenancy_id)))
        .where(Subscription.plan_id.in_(plan_ids))
        .group_by(Subscription.plan_id)
    )
    return {plan_id: int(count) for plan_id, count in rows.all()}


# --- Tenencias -----------------------------------------------------------------------------


async def get_tenancy(
    session: AsyncSession, tenancy_id: UUID, *, for_update: bool = False
) -> Tenancy | None:
    query = select(Tenancy).where(Tenancy.id == tenancy_id)
    if for_update:
        query = query.with_for_update()
    return (await session.scalars(query)).one_or_none()


async def tenancy_exists(session: AsyncSession, customer_id: UUID, product_id: UUID) -> bool:
    query = select(
        exists().where(Tenancy.customer_id == customer_id, Tenancy.product_id == product_id)
    )
    return bool(await session.scalar(query))


async def list_customer_tenancies(session: AsyncSession, customer_id: UUID) -> list[Tenancy]:
    query = select(Tenancy).where(Tenancy.customer_id == customer_id).order_by(Tenancy.created_at)
    return list((await session.scalars(query)).all())


TENANCY_SORT = SortSpec(
    {
        "customer": folded(Customer.legal_name),
        "product": folded(Product.name),
        "ends_on": Subscription.ends_on,
        "created_at": Tenancy.created_at,
    },
    default="-created_at",
    tiebreak=Tenancy.id,
)


@dataclass(frozen=True, slots=True)
class TenancyFilters:
    today: date
    customer_id: UUID | None = None
    product_id: UUID | None = None
    state: SubscriptionState | None = None
    search: str | None = None


async def list_tenancies(
    session: AsyncSession, filters: TenancyFilters, params: PageQuery
) -> tuple[list[tuple[Tenancy, Customer, Product, Subscription | None, Plan | None, str]], int]:
    state = subscription_state(filters.today).label("state")
    query = (
        select(Tenancy, Customer, Product, Subscription, Plan, state)
        .join(Customer, Customer.id == Tenancy.customer_id)
        .join(Product, Product.id == Tenancy.product_id)
        .outerjoin(Subscription, active_subscription_join())
        .outerjoin(Plan, Plan.id == Subscription.plan_id)
        .options(selectinload(Plan.prices))
    )
    if filters.customer_id is not None:
        query = query.where(Tenancy.customer_id == filters.customer_id)
    if filters.product_id is not None:
        query = query.where(Tenancy.product_id == filters.product_id)
    if filters.state is not None:
        query = query.where(subscription_state(filters.today) == filters.state.value)
    if filters.search:
        query = query.where(
            contains_folded(Customer.legal_name, filters.search)
            | contains_folded(func.coalesce(Customer.trade_name, ""), filters.search)
            | Customer.tax_id.startswith(filters.search)
        )
    rows, total = await paginate_offset(session, query, TENANCY_SORT, params)
    return [tuple(row) for row in rows], total  # type: ignore[misc]


# --- Suscripciones -------------------------------------------------------------------------

type SubscriptionRow = tuple[Subscription, PlanPrice | None, Plan, Payment | None]


def _subscription_query() -> Select[Subscription, PlanPrice, Plan, Payment]:
    return (
        select(Subscription, PlanPrice, Plan, Payment)
        .join(Plan, Plan.id == Subscription.plan_id)
        .outerjoin(PlanPrice, PlanPrice.id == Subscription.plan_price_id)
        .outerjoin(Payment, Payment.subscription_id == Subscription.id)
        .options(selectinload(Plan.prices))
    )


async def get_subscription(
    session: AsyncSession,
    tenancy_id: UUID,
    status: SubscriptionStatus,
    *,
    for_update: bool = False,
) -> SubscriptionRow | None:
    """La suscripción activa o la programada de la tenencia (a lo más una de cada una)."""
    query = _subscription_query().where(
        Subscription.tenancy_id == tenancy_id, Subscription.status == status
    )
    if for_update:
        query = query.with_for_update(of=Subscription)
    row = (await session.execute(query)).first()
    return (row[0], row[1], row[2], row[3]) if row else None


async def list_subscriptions(session: AsyncSession, tenancy_id: UUID) -> list[SubscriptionRow]:
    query = (
        _subscription_query()
        .where(Subscription.tenancy_id == tenancy_id)
        .order_by(Subscription.starts_on.desc(), Subscription.created_at.desc())
    )
    return [(r[0], r[1], r[2], r[3]) for r in (await session.execute(query)).all()]


async def due_for_activation(session: AsyncSession, today: date) -> list[Subscription]:
    query = (
        select(Subscription)
        .where(Subscription.status == SubscriptionStatus.SCHEDULED, Subscription.starts_on <= today)
        .order_by(Subscription.starts_on)
        .with_for_update(skip_locked=True)
    )
    return list((await session.scalars(query)).all())


async def due_for_expiry(session: AsyncSession, today: date) -> list[Subscription]:
    """Activas que ya no dan acceso: la prueba terminada y el periodo pagado tras su gracia."""
    query = (
        select(Subscription)
        .where(
            Subscription.status == SubscriptionStatus.ACTIVE,
            Subscription.ends_on < today,
            ~has_access(today),
        )
        .with_for_update(skip_locked=True)
    )
    return list((await session.scalars(query)).all())
