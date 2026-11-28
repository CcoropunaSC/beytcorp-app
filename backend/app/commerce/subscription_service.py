"""Suscripciones de una tenencia: cambio de plan, renovación, anulación y proceso diario.

Trasladado de ferrexie (HU-003, HU-004) y generalizado a varios SaaS y ciclos:

Tres operaciones separadas por la dirección del plan (política §3 a §5):

- Renovar: el **mismo plan** (el ciclo se puede cambiar, §5). Vigente o en prueba: al terminar
  el periodo (programada). En gracia: desde el vencimiento original, activa ya (§3.3).
  Suspendida o sin suscripción: desde hoy.
- Subir de plan: solo superiores. Vigente pagado (BC-12, §4.1): desde hoy hasta el vencimiento
  original, mismo ciclo, diferencia proporcional; la actual queda `replaced`. En prueba (BC-14):
  desde hoy con un periodo completo. En gracia o suspendida: renovación con el plan superior.
- Bajar de plan (BC-13, §4.2): solo inferiores, siempre en la renovación (mismas fechas).
- Con un periodo programado (pagado) no se renueva ni se cambia de plan: no se cancela ni se
  reemplaza; si fue un error, se anula antes (BC-23).
- Toda suscripción con cobro lleva su pago (BC-15). Cada cambio emite la licencia (BC-17).

Se separa en **cotizar** (`quote_*`, sin escribir) y **aplicar** (`apply_quote`): el owner aplica
de inmediato con un pago manual; una pasarela (preparada, sin integrar) aplicaría al confirmar el
pago.
"""

import logging
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from decimal import Decimal
from typing import Any, Literal
from uuid import UUID
from zoneinfo import ZoneInfo

from sqlalchemy.ext.asyncio import AsyncSession

from app.audit import service as audit
from app.audit.service import SYSTEM, Actor
from app.commerce import payments, repository
from app.commerce.access import grace_end
from app.commerce.billing import classify_change, period_end, upgrade_amounts
from app.commerce.models import (
    BillingCycle,
    Plan,
    PlanPrice,
    Subscription,
    SubscriptionChange,
    SubscriptionStatus,
    Tenancy,
)
from app.commerce.plan_service import get_active_plan
from app.commerce.repository import SubscriptionRow
from app.commerce.schemas import (
    ChangePreview,
    SubscriptionChangeRequest,
    SubscriptionRenewRequest,
    SubscriptionResponse,
    TenancyResponse,
)
from app.commerce.tenancy_service import get_tenancy, get_tenancy_or_404
from app.commerce.views import subscription_response
from app.core.config import get_settings
from app.core.errors import ConflictError, InvalidInputError
from app.integration.license import bump_license
from app.shared.clock import Clock

logger = logging.getLogger(__name__)

NO_ACTIVE = "No hay una suscripción activa."
SCHEDULED_EXISTS = (
    "Ya hay un periodo programado para el fin del periodo actual. Si se registró por error, "
    "anúlalo antes de renovar o cambiar de plan."
)
ZERO = Decimal("0.00")
Operation = Literal["renew", "upgrade", "downgrade"]
PaymentRecorder = Callable[[Subscription], Awaitable[object]]


@dataclass(frozen=True, slots=True)
class Quote:
    """Cambio calculado: lo comparten la vista previa y la aplicación."""

    change_type: SubscriptionChange
    plan: Plan
    price: PlanPrice
    starts_on: date
    ends_on: date
    credit: Decimal
    status: SubscriptionStatus  # active (empieza hoy) o scheduled
    current: Subscription | None  # la activa que se reemplaza o a la que sigue
    previous: Subscription | None  # la anterior en el historial (None tras anular el único)
    prorated_price: Decimal | None = (
        None  # upgrade: valor del plan superior por los días que quedan
    )
    # El periodo nuevo reemplaza al actual hoy (subida vigente o desde la prueba): el actual
    # queda «Cambio de plan» y, si se anula el nuevo, vuelve a estar vigente.
    replaces_current: bool = False

    @property
    def period_price(self) -> Decimal:
        """Precio del periodo: el del ciclo completo, o el prorrateado de un upgrade."""
        return self.price.price if self.prorated_price is None else self.prorated_price

    @property
    def amount_due(self) -> Decimal:
        return self.period_price - self.credit

    def preview(self) -> ChangePreview:
        return ChangePreview(
            change_type=self.change_type,
            plan_id=self.plan.id,
            plan_name=self.plan.name,
            billing_cycle=self.price.billing_cycle,
            starts_on=self.starts_on,
            ends_on=self.ends_on,
            currency=self.plan.currency,
            price=self.period_price,
            credit_applied=self.credit,
            amount_due=self.amount_due,
        )


def _price(plan: Plan, cycle: BillingCycle) -> PlanPrice:
    price = plan.price_for(cycle)
    if price is None:
        raise ConflictError(
            f"El plan «{plan.name}» no se vende en ese ciclo de cobro.", code="cycle_not_offered"
        )
    return price


async def _rows(
    session: AsyncSession, tenancy_id: UUID, lock: bool
) -> tuple[SubscriptionRow | None, SubscriptionRow | None]:
    active = await repository.get_subscription(
        session, tenancy_id, SubscriptionStatus.ACTIVE, for_update=lock
    )
    scheduled = await repository.get_subscription(
        session, tenancy_id, SubscriptionStatus.SCHEDULED, for_update=lock
    )
    return active, scheduled


async def quote_change(
    session: AsyncSession,
    tenancy: Tenancy,
    plan_id: UUID,
    cycle: BillingCycle | None,
    today: date,
    *,
    lock: bool = False,
) -> Quote:
    """«Subir de plan»: solo a un plan superior.

    - Vigente y pagado (BC-12, política §4.1): desde hoy hasta el vencimiento original, con el
      mismo ciclo, cobrando la diferencia proporcional.
    - En prueba (BC-14): el plan superior empieza hoy con un periodo completo del ciclo elegido.
    - En gracia, suspendida o sin suscripción: la política no cambia de plan en la gracia, se
      renueva (§3.3, §4.1): es una renovación con el plan superior y sus mismas fechas.
    """
    active, scheduled = await _rows(session, tenancy.id, lock)
    if scheduled is not None:  # pagado: no se cancela ni se reemplaza (no hay devoluciones)
        raise ConflictError(SCHEDULED_EXISTS, code="already_scheduled")
    if active is not None and active[0].ends_on >= today:
        current, current_price, current_plan, _ = active
        if current.is_trial or current_price is None:
            return await _quote_upgrade_from_trial(
                session, tenancy, current, current_plan, plan_id, cycle, today
            )
        return await _quote_prorated_upgrade(
            session, tenancy, current, current_price, current_plan, plan_id, cycle, today
        )
    slot = await _renewal_slot(session, tenancy, today, lock)
    plan = await _plan_in_direction(session, tenancy, slot.previous_plan, plan_id, upgrade=True)
    return _slot_quote(slot, plan, cycle, SubscriptionChange.UPGRADE)


async def _quote_prorated_upgrade(
    session: AsyncSession,
    tenancy: Tenancy,
    current: Subscription,
    current_price: PlanPrice,
    current_plan: Plan,
    plan_id: UUID,
    cycle: BillingCycle | None,
    today: date,
) -> Quote:
    """BC-12: subida inmediata de un periodo pagado vigente, con prorrateo."""
    new_plan = await _plan_in_direction(session, tenancy, current_plan, plan_id, upgrade=True)
    cycle_now = current_price.billing_cycle
    if cycle not in (None, cycle_now):
        raise ConflictError(
            "La subida conserva el ciclo actual; el ciclo cambia al renovar.",
            code="upgrade_keeps_cycle",
        )
    price = _price(new_plan, cycle_now)
    value, credit = upgrade_amounts(
        current_price=current.price,
        current_starts_on=current.starts_on,
        ends_on=current.ends_on,
        new_cycle_price=price.price,
        months=cycle_now.months,
        today=today,
    )
    if value - credit <= 0:
        raise ConflictError(
            "La diferencia a pagar no es positiva: acuerda el cambio y aplícalo al renovar.",
            code="upgrade_not_positive",
        )
    return Quote(
        SubscriptionChange.UPGRADE,
        new_plan,
        price,
        today,
        current.ends_on,  # conserva el vencimiento original
        credit,
        SubscriptionStatus.ACTIVE,
        current,
        current,
        value,
        replaces_current=True,
    )


async def _plan_in_direction(
    session: AsyncSession,
    tenancy: Tenancy,
    reference: Plan | None,
    plan_id: UUID,
    *,
    upgrade: bool,
) -> Plan:
    """Plan activo del SaaS, superior (subir) o inferior (bajar) al de referencia."""
    plan = await get_active_plan(session, plan_id, tenancy.product_id)
    if reference is None:
        raise ConflictError(
            "No hay un plan anterior con qué comparar: usa «Renovar» y elige el plan.",
            code="no_previous_plan",
        )
    if plan.id == reference.id:
        raise ConflictError(
            "Es el mismo plan: usa «Renovar» (ahí también se cambia el ciclo).", code="same_plan"
        )
    direction = classify_change(reference.rank, plan.rank)
    if upgrade and direction != SubscriptionChange.UPGRADE:
        raise ConflictError("Ese plan es inferior: usa «Bajar de plan».", code="not_an_upgrade")
    if not upgrade and direction != SubscriptionChange.DOWNGRADE:
        raise ConflictError("Ese plan es superior: usa «Subir de plan».", code="not_a_downgrade")
    return plan


async def _quote_upgrade_from_trial(
    session: AsyncSession,
    tenancy: Tenancy,
    trial: Subscription,
    trial_plan: Plan,
    plan_id: UUID,
    cycle: BillingCycle | None,
    today: date,
) -> Quote:
    """Subida desde la prueba (BC-14): un plan superior pagado **desde hoy**, con el ciclo
    elegido y su precio completo (la prueba no tiene pago que acreditar). La prueba termina hoy
    (queda «Cambio de plan»). Nunca da otra prueba, aunque el plan nuevo tenga días de prueba."""
    new_plan = await _plan_in_direction(session, tenancy, trial_plan, plan_id, upgrade=True)
    if cycle is None:
        raise InvalidInputError(
            "Indica el ciclo de cobro: la prueba no tiene ciclo.", code="cycle_required"
        )
    price = _price(new_plan, cycle)
    return Quote(
        SubscriptionChange.UPGRADE,
        new_plan,
        price,
        today,
        period_end(today, cycle),
        ZERO,
        SubscriptionStatus.ACTIVE,
        trial,
        trial,
        replaces_current=True,
    )


@dataclass(frozen=True, slots=True)
class RenewalSlot:
    """Dónde empieza el periodo siguiente y qué periodo lo precede (BC-13, política §3.3)."""

    starts_on: date
    status: SubscriptionStatus
    chained: Subscription | None  # la activa a la que sigue (o que vence al activarse)
    previous: Subscription | None
    previous_price: PlanPrice | None
    previous_plan: Plan | None


async def _renewal_slot(
    session: AsyncSession, tenancy: Tenancy, today: date, lock: bool
) -> RenewalSlot:
    """- Vigente (también en prueba): empieza al día siguiente del fin; queda programado.
    - En gracia: empieza al día siguiente del vencimiento original (la gracia no amplía el
      periodo, §3.3) y se activa ya.
    - Suspendida (tras la gracia) o sin suscripción: empieza hoy."""
    active, scheduled = await _rows(session, tenancy.id, lock)
    if scheduled is not None:
        raise ConflictError(SCHEDULED_EXISTS, code="already_scheduled")
    if active is not None:
        current, current_price, current_plan, _ = active
        if current.ends_on >= today:
            starts_on, status = current.ends_on + timedelta(days=1), SubscriptionStatus.SCHEDULED
        elif grace_end(current) >= today:
            starts_on, status = current.ends_on + timedelta(days=1), SubscriptionStatus.ACTIVE
        else:  # vencida tras la gracia, aunque el proceso diario aún no la marque
            starts_on, status = today, SubscriptionStatus.ACTIVE
        return RenewalSlot(starts_on, status, current, current, current_price, current_plan)
    history = [
        row
        for row in await repository.list_subscriptions(session, tenancy.id)
        if row[0].status != SubscriptionStatus.VOIDED  # un anulado no cuenta como anterior
    ]
    if history:
        previous, previous_price, previous_plan, _ = history[0]
        return RenewalSlot(
            today, SubscriptionStatus.ACTIVE, None, previous, previous_price, previous_plan
        )
    # Solo hay periodos anulados (BC-23): se registra de nuevo con plan y ciclo.
    return RenewalSlot(today, SubscriptionStatus.ACTIVE, None, None, None, None)


def _slot_quote(
    slot: RenewalSlot, plan: Plan, cycle: BillingCycle | None, change: SubscriptionChange
) -> Quote:
    cycle = cycle or (slot.previous_price.billing_cycle if slot.previous_price else None)
    if cycle is None:
        raise InvalidInputError(
            "Indica el ciclo de cobro: la suscripción anterior era de prueba.",
            code="cycle_required",
        )
    if slot.previous is None:
        change = SubscriptionChange.NEW
    return Quote(
        change,
        plan,
        _price(plan, cycle),
        slot.starts_on,
        period_end(slot.starts_on, cycle),
        ZERO,
        slot.status,
        slot.chained,
        slot.previous,
    )


async def quote_renewal(
    session: AsyncSession,
    tenancy: Tenancy,
    plan_id: UUID | None,
    cycle: BillingCycle | None,
    today: date,
    *,
    lock: bool = False,
) -> Quote:
    """«Renovar»: periodo siguiente con el **mismo plan** (el ciclo se puede cambiar, política
    §5), en las fechas de `_renewal_slot`. Para otro plan: «Subir de plan» o «Bajar de plan».
    Solo si no hay un periodo anterior (todos anulados) se elige el plan."""
    slot = await _renewal_slot(session, tenancy, today, lock)
    if slot.previous_plan is None:
        if plan_id is None:
            raise InvalidInputError("Indica el plan.", code="plan_required")
        plan = await get_active_plan(session, plan_id, tenancy.product_id)
    else:
        if plan_id is not None and plan_id != slot.previous_plan.id:
            raise ConflictError(
                "«Renovar» mantiene el plan. Para cambiarlo usa «Subir de plan» o «Bajar de plan».",
                code="renew_keeps_plan",
            )
        plan = await get_active_plan(session, slot.previous_plan.id, tenancy.product_id)
    return _slot_quote(slot, plan, cycle, SubscriptionChange.RENEWAL)


async def quote_downgrade(
    session: AsyncSession,
    tenancy: Tenancy,
    plan_id: UUID,
    cycle: BillingCycle | None,
    today: date,
    *,
    lock: bool = False,
) -> Quote:
    """«Bajar de plan» (BC-13, política §4.2): solo a un plan inferior y siempre en la
    renovación: conserva el plan actual hasta su fin (o el de la prueba) y el inferior empieza
    al día siguiente, al precio vigente. En gracia cuenta desde el vencimiento; suspendida, hoy."""
    slot = await _renewal_slot(session, tenancy, today, lock)
    plan = await _plan_in_direction(session, tenancy, slot.previous_plan, plan_id, upgrade=False)
    return _slot_quote(slot, plan, cycle, SubscriptionChange.DOWNGRADE)


def _end(subscription: Subscription, status: SubscriptionStatus, now: datetime) -> None:
    subscription.status = status
    subscription.ended_at = now


def _audit_data(subscription: Subscription, plan: Plan, price: PlanPrice | None) -> dict[str, Any]:
    return {
        "plan_code": plan.code,
        "billing_cycle": price.billing_cycle.value if price else None,
        "is_trial": subscription.is_trial,
        "status": subscription.status.value,
        "change_type": subscription.change_type.value,
        "starts_on": subscription.starts_on.isoformat(),
        "ends_on": subscription.ends_on.isoformat(),
        "price": str(subscription.price),
        "credit_applied": str(subscription.credit_applied),
        "amount_due": str(subscription.amount_due),
    }


async def apply_quote(
    session: AsyncSession,
    actor: Actor,
    clock: Clock,
    tenancy: Tenancy,
    quote: Quote,
    record_payment: PaymentRecorder,
) -> Subscription:
    """Aplica la cotización: termina o encadena la actual, crea el periodo, registra su pago,
    emite la licencia y lo audita. La tenencia debe estar bloqueada (FOR UPDATE)."""
    now = clock.now()
    if quote.replaces_current and quote.current is not None:
        _end(quote.current, SubscriptionStatus.REPLACED, now)
    elif quote.status == SubscriptionStatus.ACTIVE and quote.current is not None:
        _end(quote.current, SubscriptionStatus.EXPIRED, now)  # renovación en gracia o tras ella
    await session.flush()
    subscription = Subscription(
        tenancy_id=tenancy.id,
        customer_id=tenancy.customer_id,
        product_id=tenancy.product_id,
        plan_id=quote.plan.id,
        plan_price_id=quote.price.id,
        status=quote.status,
        change_type=quote.change_type,
        starts_on=quote.starts_on,
        ends_on=quote.ends_on,
        currency=quote.plan.currency,
        price=quote.period_price,
        credit_applied=quote.credit,
        amount_due=quote.amount_due,
        previous_subscription_id=quote.previous.id if quote.previous else None,
    )
    session.add(subscription)
    await session.flush()
    await record_payment(subscription)  # BC-15
    await bump_license(session, tenancy)  # BC-17
    await audit.record(
        session,
        actor,
        action=f"subscription.{_verb(quote.change_type)}",
        entity_type="subscription",
        entity_id=subscription.id,
        customer_id=tenancy.customer_id,
        after=_audit_data(subscription, quote.plan, quote.price),
    )
    return subscription


def _verb(change: SubscriptionChange) -> str:
    return {"renewal": "renewed", "upgrade": "upgraded", "downgrade": "downgraded"}.get(
        change.value, "created"
    )


def _manual_payment(
    session: AsyncSession, clock: Clock, actor: Actor, data: Any
) -> PaymentRecorder:
    async def record(subscription: Subscription) -> object:
        assert actor.user_id is not None  # noqa: S101 - solo el staff registra pagos manuales
        return await payments.declare_manual(session, clock, subscription, data, actor.user_id)

    return record


# --- Operaciones del staff -----------------------------------------------------------------


async def list_history(
    session: AsyncSession,
    tenancy_id: UUID,
    today: date | None = None,
    *,
    include_voided: bool = True,
) -> list[SubscriptionResponse]:
    """Historial. Con `today` (consola) marca el periodo que se puede anular (BC-23). El portal
    lo pide sin los periodos anulados: la anulación solo la ve el owner."""
    await get_tenancy_or_404(session, tenancy_id)
    rows = await repository.list_subscriptions(session, tenancy_id)
    if not include_voided:
        rows = [r for r in rows if r[0].status != SubscriptionStatus.VOIDED]
    voidable = None
    if today is not None:
        voidable = voidable_id([r[0] for r in rows], today)
    return [
        subscription_response(*row).model_copy(
            update={
                "voidable": row[0].id == voidable,
                "voidable_until": void_deadline(row[0]) if row[0].id == voidable else None,
            }
        )
        for row in rows
    ]


async def preview(
    session: AsyncSession,
    clock: Clock,
    tenancy_id: UUID,
    *,
    operation: Operation,
    plan_id: UUID | None,
    cycle: BillingCycle | None,
) -> ChangePreview:
    tenancy = await get_tenancy_or_404(session, tenancy_id)
    if operation == "renew":
        quote = await quote_renewal(session, tenancy, plan_id, cycle, clock.today())
    else:
        if plan_id is None:
            raise InvalidInputError("Indica el plan.", code="plan_required")
        quoter = quote_change if operation == "upgrade" else quote_downgrade
        quote = await quoter(session, tenancy, plan_id, cycle, clock.today())
    return quote.preview()


async def change_plan(
    session: AsyncSession,
    actor: Actor,
    clock: Clock,
    tenancy_id: UUID,
    data: SubscriptionChangeRequest,
) -> TenancyResponse:
    tenancy = await get_tenancy_or_404(session, tenancy_id, for_update=True)
    quote = await quote_change(
        session, tenancy, data.plan_id, data.billing_cycle, clock.today(), lock=True
    )
    await apply_quote(
        session, actor, clock, tenancy, quote, _manual_payment(session, clock, actor, data.payment)
    )
    return await get_tenancy(session, tenancy.id, clock.today())


async def renew(
    session: AsyncSession,
    actor: Actor,
    clock: Clock,
    tenancy_id: UUID,
    data: SubscriptionRenewRequest,
) -> TenancyResponse:
    tenancy = await get_tenancy_or_404(session, tenancy_id, for_update=True)
    quote = await quote_renewal(
        session, tenancy, data.plan_id, data.billing_cycle, clock.today(), lock=True
    )
    await apply_quote(
        session, actor, clock, tenancy, quote, _manual_payment(session, clock, actor, data.payment)
    )
    return await get_tenancy(session, tenancy.id, clock.today())


async def downgrade_plan(
    session: AsyncSession,
    actor: Actor,
    clock: Clock,
    tenancy_id: UUID,
    data: SubscriptionChangeRequest,
) -> TenancyResponse:
    tenancy = await get_tenancy_or_404(session, tenancy_id, for_update=True)
    quote = await quote_downgrade(
        session, tenancy, data.plan_id, data.billing_cycle, clock.today(), lock=True
    )
    await apply_quote(
        session, actor, clock, tenancy, quote, _manual_payment(session, clock, actor, data.payment)
    )
    return await get_tenancy(session, tenancy.id, clock.today())


VOID_NOT_ALLOWED = (
    "Solo se anula el último periodo registrado y hasta {days} días después de registrarlo. "
    "Pasado ese plazo, o si es un periodo anterior, ya no se puede anular."
)


def registered_on(subscription: Subscription) -> date:
    """Día (hora de Lima) en que se registró el periodo."""
    zone = ZoneInfo(get_settings().APP_TIMEZONE)
    return subscription.created_at.astimezone(zone).date()


def void_deadline(subscription: Subscription) -> date:
    """Último día en que se puede anular (BC-23)."""
    return registered_on(subscription) + timedelta(days=get_settings().VOID_WINDOW_DAYS)


def voidable_id(subscriptions: list[Subscription], today: date) -> UUID | None:
    """BC-23: el último periodo registrado (sin contar los ya anulados), solo hasta
    `VOID_WINDOW_DAYS` días después de registrarlo. Pasado el plazo ya se consideró aceptado
    (p. ej. un periodo anual no se anula al día 350)."""
    effective = [s for s in subscriptions if s.status != SubscriptionStatus.VOIDED]
    if not effective:
        return None
    last = max(effective, key=lambda s: s.created_at)
    return last.id if today <= void_deadline(last) else None


async def _restore_previous(session: AsyncSession, voided: Subscription, today: date) -> None:
    """Deshace lo que hizo el periodo anulado con el anterior:

    - Subida (vigente o desde la prueba): el anterior quedó «Cambio de plan» y vuelve a regir.
    - Renovación activada en la gracia: el anterior quedó «Vencido» al registrarla; si su gracia
      sigue corriendo, vuelve a regir (el cliente conserva la gracia que le quedaba).
    """
    previous_id = voided.previous_subscription_id
    if previous_id is None:
        return
    previous = await session.get(Subscription, previous_id, with_for_update=True)
    if previous is None:
        return
    reopen = previous.status == SubscriptionStatus.REPLACED or (
        previous.status == SubscriptionStatus.EXPIRED and grace_end(previous) >= today
    )
    if reopen:
        previous.status, previous.ended_at = SubscriptionStatus.ACTIVE, None
        await session.flush()


async def void_last_period(
    session: AsyncSession, actor: Actor, clock: Clock, tenancy_id: UUID, reason: str
) -> TenancyResponse:
    """BC-23: anula el último periodo registrado por error, hasta `VOID_WINDOW_DAYS` días después
    de registrarlo (no hay devoluciones). Queda «Anulado» con la fecha y el motivo (solo lo ve el
    owner); su pago se conserva (append-only) pero deja de contar como cobrado. El periodo
    anterior vuelve a regir si el anulado lo había cerrado (`_restore_previous`)."""
    tenancy = await get_tenancy_or_404(session, tenancy_id, for_update=True)
    rows = await repository.list_subscriptions(session, tenancy.id)
    target_id = voidable_id([r[0] for r in rows], clock.today())
    if target_id is None:
        raise ConflictError(
            VOID_NOT_ALLOWED.format(days=get_settings().VOID_WINDOW_DAYS),
            code="period_not_voidable",
        )
    subscription, price, plan, _ = next(r for r in rows if r[0].id == target_id)
    before = _audit_data(subscription, plan, price)
    _end(subscription, SubscriptionStatus.VOIDED, clock.now())
    subscription.cancel_reason = reason
    await session.flush()
    await _restore_previous(session, subscription, clock.today())
    await bump_license(session, tenancy)
    await audit.record(
        session,
        actor,
        action="subscription.voided",
        entity_type="subscription",
        entity_id=subscription.id,
        customer_id=tenancy.customer_id,
        before=before,
        after=_audit_data(subscription, plan, price),
        reason=reason,
    )
    return await get_tenancy(session, tenancy.id, clock.today())


# --- Proceso diario (BC-19) ----------------------------------------------------------------


@dataclass(frozen=True, slots=True)
class RolloverResult:
    activated: int
    expired: int


async def roll_subscriptions(session: AsyncSession, clock: Clock) -> RolloverResult:
    """Activa lo programado y vence lo terminado; emite la licencia de cada tenencia afectada.
    Idempotente; SKIP LOCKED evita que dos instancias procesen la misma fila."""
    today, now = clock.today(), clock.now()
    touched: set[UUID] = set()
    activated = 0
    for scheduled in await repository.due_for_activation(session, today):
        previous = await repository.get_subscription(
            session, scheduled.tenancy_id, SubscriptionStatus.ACTIVE, for_update=True
        )
        if previous is not None:
            _end(previous[0], SubscriptionStatus.EXPIRED, now)
            await session.flush()
        scheduled.status = SubscriptionStatus.ACTIVE
        await session.flush()
        await _system_audit(session, "subscription.activated", scheduled)
        touched.add(scheduled.tenancy_id)
        activated += 1
    expired = 0
    for subscription in await repository.due_for_expiry(session, today):
        _end(subscription, SubscriptionStatus.EXPIRED, now)
        await _system_audit(session, "subscription.expired", subscription)
        touched.add(subscription.tenancy_id)
        expired += 1
    await session.flush()
    for tenancy_id in sorted(touched):
        tenancy = await repository.get_tenancy(session, tenancy_id, for_update=True)
        if tenancy is not None:
            await bump_license(session, tenancy)
    logger.info("subscription_rollover", extra={"activated": activated, "expired": expired})
    return RolloverResult(activated=activated, expired=expired)


async def _system_audit(session: AsyncSession, action: str, subscription: Subscription) -> None:
    await audit.record(
        session,
        SYSTEM,
        action=action,
        entity_type="subscription",
        entity_id=subscription.id,
        customer_id=subscription.customer_id,
    )
