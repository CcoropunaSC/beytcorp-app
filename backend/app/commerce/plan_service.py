"""Planes de cada SaaS (BC-05 a BC-08). Corre con la sesión del staff; cada cambio se audita."""

from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.audit import service as audit
from app.audit.service import Actor
from app.catalog.models import Product
from app.commerce import repository
from app.commerce.billing import PlanShape, order_violations
from app.commerce.models import Plan, PlanPrice
from app.commerce.schemas import (
    PlanCreate,
    PlanPricesUpdate,
    PlanResponse,
    PlanUpdate,
)
from app.commerce.views import plan_response
from app.core.errors import BusinessRuleViolation, ConflictError, InvalidInputError, NotFoundError

PLAN_NOT_FOUND = "El plan no existe."
PRODUCT_NOT_FOUND = "El SaaS no existe."


def _shape(plan: Plan) -> PlanShape:
    return PlanShape(name=plan.name, prices={p.billing_cycle: p.price for p in plan.prices})


async def _ensure_order(session: AsyncSession, plan: Plan) -> None:
    """BC-08: más caro que el plan de rank inmediato inferior y más barato que el superior."""
    lower, upper = await repository.get_neighbors(session, plan.product_id, plan.rank)
    shape = _shape(plan)
    problems: list[str] = []
    if lower is not None:
        problems += order_violations(shape, _shape(lower))
    if upper is not None:
        problems += [
            f"{p} (lo exige «{upper.name}»)" for p in order_violations(_shape(upper), shape)
        ]
    if problems:
        raise BusinessRuleViolation(
            "BC-08", "El plan no respeta el orden comercial: " + "; ".join(problems) + "."
        )


def _audit_data(plan: Plan) -> dict[str, Any]:
    return {
        "code": plan.code,
        "rank": plan.rank,
        "name": plan.name,
        "description": plan.description,
        "currency": plan.currency,
        "trial_days": plan.trial_days,
        "is_active": plan.is_active,
        "is_public": plan.is_public,
        "is_featured": plan.is_featured,
    }


async def list_plans(
    session: AsyncSession, product_id: UUID | None, is_active: bool | None
) -> list[PlanResponse]:
    plans = await repository.list_plans(session, product_id=product_id, is_active=is_active)
    counts = await repository.count_tenancies_by_plan(session, [p.id for p in plans])
    return [plan_response(p, counts.get(p.id, 0)) for p in plans]


async def get_plan(session: AsyncSession, plan_id: UUID) -> PlanResponse:
    plan = await repository.get_plan(session, plan_id)
    if plan is None:
        raise NotFoundError(PLAN_NOT_FOUND)
    counts = await repository.count_tenancies_by_plan(session, [plan.id])
    return plan_response(plan, counts.get(plan.id, 0))


async def create_plan(session: AsyncSession, actor: Actor, data: PlanCreate) -> PlanResponse:
    """Crea el plan con sus precios en una transacción."""
    product = await session.get(Product, data.product_id)
    if product is None:
        raise NotFoundError(PRODUCT_NOT_FOUND)
    if await repository.plan_code_exists(session, product.id, data.code):
        raise ConflictError(
            f"Ya existe un plan con el código '{data.code}'.", code="plan_code_taken"
        )
    if await repository.plan_rank_exists(session, product.id, data.rank):
        raise ConflictError(f"Ya existe un plan en el orden {data.rank}.", code="plan_rank_taken")
    plan = Plan(**data.model_dump(exclude={"prices"}))
    plan.prices = [PlanPrice(billing_cycle=p.billing_cycle, price=p.price) for p in data.prices]
    await _ensure_order(session, plan)
    session.add(plan)
    await session.flush()
    await audit.record(
        session,
        actor,
        action="plan.created",
        entity_type="plan",
        entity_id=plan.id,
        customer_id=None,
        after={
            **_audit_data(plan),
            "product": product.code,
            "prices": {p.billing_cycle.value: str(p.price) for p in plan.prices},
        },
    )
    session.expunge(plan)
    return await get_plan(session, plan.id)


async def update_plan(
    session: AsyncSession, actor: Actor, plan_id: UUID, data: PlanUpdate
) -> PlanResponse:
    """Solo datos visibles (BC-05). Los precios se editan aparte (`update_prices`); código y
    orden no se editan: se crea otro plan."""
    plan = await repository.get_plan(session, plan_id, for_update=True)
    if plan is None:
        raise NotFoundError(PLAN_NOT_FOUND)
    before = _audit_data(plan)
    for field, value in data.changes().items():
        setattr(plan, field, value)
    await session.flush()
    after = _audit_data(plan)
    if after != before:
        await audit.record(
            session,
            actor,
            action="plan.updated",
            entity_type="plan",
            entity_id=plan.id,
            customer_id=None,
            before=before,
            after=after,
        )
    session.expire(plan)
    return await get_plan(session, plan_id)


async def update_prices(
    session: AsyncSession, actor: Actor, plan_id: UUID, data: PlanPricesUpdate
) -> PlanResponse:
    """Actualiza el precio de ciclos que el plan ya vende (política §9), respetando el orden
    comercial (BC-08). No cambia periodos ya registrados: cada uno guarda su precio."""
    plan = await repository.get_plan(session, plan_id, for_update=True)
    if plan is None:
        raise NotFoundError(PLAN_NOT_FOUND)
    by_cycle = {p.billing_cycle: p for p in plan.prices}
    cycles = [item.billing_cycle for item in data.prices]
    if len(set(cycles)) != len(cycles):
        raise InvalidInputError("Cada ciclo va una sola vez.", code="duplicate_cycle")
    missing = [c.value for c in cycles if c not in by_cycle]
    if missing:
        raise InvalidInputError(
            "El plan no se vende en ese ciclo: " + ", ".join(missing) + ".",
            code="cycle_not_offered",
        )
    before = {c.value: str(p.price) for c, p in by_cycle.items()}
    for item in data.prices:
        by_cycle[item.billing_cycle].price = item.price
    await _ensure_order(session, plan)
    await session.flush()
    after = {c.value: str(p.price) for c, p in by_cycle.items()}
    if after != before:
        await audit.record(
            session,
            actor,
            action="plan.prices_updated",
            entity_type="plan",
            entity_id=plan.id,
            customer_id=None,
            before={"prices": before},
            after={"prices": after},
        )
    session.expire(plan)
    return await get_plan(session, plan_id)


async def delete_plan(session: AsyncSession, actor: Actor, plan_id: UUID) -> None:
    """Un plan usado por alguna suscripción no se elimina: se desactiva (BC-05)."""
    plan = await repository.get_plan(session, plan_id, for_update=True)
    if plan is None:
        raise NotFoundError(PLAN_NOT_FOUND)
    if await repository.plan_in_use(session, plan_id):
        raise ConflictError(
            "El plan ya se usó en alguna suscripción. Desactívalo en lugar de eliminarlo.",
            code="plan_in_use",
        )
    before = _audit_data(plan)
    await session.delete(plan)
    await session.flush()
    await audit.record(
        session,
        actor,
        action="plan.deleted",
        entity_type="plan",
        entity_id=plan_id,
        customer_id=None,
        before=before,
    )


async def get_active_plan(
    session: AsyncSession, plan_id: UUID, product_id: UUID | None = None
) -> Plan:
    """Plan contratable: existe, está activo y (si se indica) es del SaaS de la tenencia."""
    plan = await repository.get_plan(session, plan_id)
    if plan is None or (product_id is not None and plan.product_id != product_id):
        raise NotFoundError(PLAN_NOT_FOUND)
    if not plan.is_active:
        raise ConflictError("El plan está desactivado; elige un plan activo.", code="plan_inactive")
    return plan
