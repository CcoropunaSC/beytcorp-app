"""Indicadores del backoffice (`/admin/dashboard`)."""

from datetime import timedelta
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.audit.service import Actor
from app.commerce.access import has_access, is_current
from app.commerce.models import (
    Payment,
    PlanPrice,
    Subscription,
    SubscriptionStatus,
    Tenancy,
)
from app.core.database import get_staff_session
from app.customers.models import Customer
from app.iam.dependencies import staff_actor
from app.iam.permissions import Access, Module
from app.shared.clock import Clock, get_clock

router = APIRouter(prefix="/admin/dashboard", tags=["admin-dashboard"])


class MoneyByCurrency(BaseModel):
    currency: str
    amount: Decimal


class Dashboard(BaseModel):
    active_customers: int
    active_tenancies: int = Field(description="Tenencias con suscripción vigente hoy")
    trials: int
    expiring_soon: int = Field(description="Vigentes que terminan en los próximos 7 días")
    in_grace: int = Field(description="Vencidas dentro del período de gracia (deben renovar)")
    mrr: list[MoneyByCurrency] = Field(description="Ingreso mensual recurrente equivalente")
    collected_this_month: list[MoneyByCurrency]


async def _count(session: AsyncSession, query: object) -> int:
    return int(await session.scalar(query) or 0)  # type: ignore[call-overload]


@router.get("")
async def dashboard(
    _: Annotated[Actor, Depends(staff_actor(Module.DASHBOARD, Access.VIEW))],
    session: Annotated[AsyncSession, Depends(get_staff_session, scope="function")],
    clock: Annotated[Clock, Depends(get_clock)],
) -> Dashboard:
    today = clock.today()
    current = (
        select(func.count())
        .select_from(Subscription)
        .join(Tenancy, Tenancy.id == Subscription.tenancy_id)
        .where(is_current(today))
    )
    mrr_rows = await session.execute(
        # Precio de lista del plan y ciclo: un periodo prorrateado (upgrade) no altera el MRR.
        select(Subscription.currency, PlanPrice.price, PlanPrice.billing_cycle)
        .join(PlanPrice, PlanPrice.id == Subscription.plan_price_id)
        .join(Tenancy, Tenancy.id == Subscription.tenancy_id)
        .where(is_current(today))
    )
    mrr: dict[str, Decimal] = {}
    for currency, price, cycle in mrr_rows.all():
        mrr[currency] = mrr.get(currency, Decimal(0)) + price / cycle.months
    collected = await session.execute(
        select(Payment.currency, func.sum(Payment.amount))
        .join(Subscription, Subscription.id == Payment.subscription_id)
        .where(
            Payment.paid_on >= today.replace(day=1),
            Subscription.status != SubscriptionStatus.VOIDED,  # BC-23: anulado no es cobrado
        )
        .group_by(Payment.currency)
    )
    return Dashboard(
        active_customers=await _count(session, select(func.count()).select_from(Customer)),
        active_tenancies=await _count(session, current),
        trials=await _count(session, current.where(Subscription.is_trial)),
        expiring_soon=await _count(
            session, current.where(Subscription.ends_on <= today + timedelta(days=7))
        ),
        in_grace=await _count(
            session,
            select(func.count())
            .select_from(Subscription)
            .where(has_access(today), Subscription.ends_on < today),
        ),
        mrr=[
            MoneyByCurrency(currency=c, amount=a.quantize(Decimal("0.01"))) for c, a in mrr.items()
        ],
        collected_this_month=[MoneyByCurrency(currency=c, amount=a) for c, a in collected.all()],
    )
