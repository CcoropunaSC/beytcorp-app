"""Vigencia de una tenencia (BC-11). Única fuente de la regla; no la repitas en otro módulo.

- Vigente: existe una suscripción `active` con `ends_on >= hoy`, con "hoy" en America/Lima
  (`Clock.today()`). Se evalúa por fecha en cada consulta, aunque el proceso diario todavía no
  la haya marcado `expired`.
- Período de gracia (política §4.3): un periodo **pagado** vencido mantiene el acceso
  `GRACE_DAYS` días fijos (estado `grace`). No amplía el periodo: la renovación cuenta desde el
  vencimiento original. Una prueba termina en su fecha, sin gracia.
- `access_until` de la licencia (BC-17): último día con acceso, con la gracia incluida y
  encadenando la suscripción programada que empieza justo al día siguiente del fin de la activa.
"""

from datetime import date, timedelta

from sqlalchemy import and_, case, or_
from sqlalchemy.sql.elements import ColumnElement

from app.commerce.models import (
    Subscription,
    SubscriptionState,
    SubscriptionStatus,
    Tenancy,
)
from app.core.config import get_settings


def grace_days() -> int:
    return get_settings().GRACE_DAYS


def is_current(today: date) -> ColumnElement[bool]:
    """Periodo en curso (sin contar la gracia): lo que cuenta como vigente y facturado."""
    return and_(Subscription.status == SubscriptionStatus.ACTIVE, Subscription.ends_on >= today)


def has_access(today: date) -> ColumnElement[bool]:
    """En curso, o pagado y vencido dentro del período de gracia."""
    in_grace = and_(
        Subscription.is_trial.is_(False),
        Subscription.ends_on >= today - timedelta(days=grace_days()),
    )
    return and_(
        Subscription.status == SubscriptionStatus.ACTIVE,
        or_(Subscription.ends_on >= today, in_grace),
    )


def subscription_state(today: date) -> ColumnElement[str]:
    """`active`, `trial`, `grace` o `none` sobre una consulta con la suscripción activa unida por
    la izquierda (`active_subscription_join`); sin fila unida, `none`."""
    return case(
        (
            is_current(today),
            case((Subscription.is_trial, SubscriptionState.TRIAL.value), else_="active"),
        ),
        (has_access(today), SubscriptionState.GRACE.value),
        else_=SubscriptionState.NONE.value,
    )


def active_subscription_join() -> ColumnElement[bool]:
    """Condición del LEFT JOIN de una tenencia con su suscripción `active` (a lo más una)."""
    return and_(
        Subscription.tenancy_id == Tenancy.id,
        Subscription.status == SubscriptionStatus.ACTIVE,
    )


def grace_end(subscription: Subscription) -> date:
    """Último día con acceso de un periodo: su fin, más la gracia si es pagado."""
    if subscription.is_trial:
        return subscription.ends_on
    return subscription.ends_on + timedelta(days=grace_days())


def state_of(active: Subscription | None, today: date) -> SubscriptionState:
    """La misma regla en Python, para una suscripción ya cargada."""
    if active is None or active.status != SubscriptionStatus.ACTIVE:
        return SubscriptionState.NONE
    if active.ends_on >= today:
        return SubscriptionState.TRIAL if active.is_trial else SubscriptionState.ACTIVE
    if grace_end(active) >= today:
        return SubscriptionState.GRACE
    return SubscriptionState.NONE


def access_until(
    active: Subscription | None, scheduled: Subscription | None, today: date
) -> date | None:
    """Último día con acceso (gracia incluida), o None si hoy no hay acceso.

    Si hay un periodo programado que empieza al día siguiente del fin de la activa, el acceso
    sigue hasta el fin de ese periodo (más su gracia): así el SaaS no bloquea en el cambio de
    periodo aunque el evento de activación llegue tarde.
    """
    if state_of(active, today) == SubscriptionState.NONE:
        return None
    assert active is not None  # noqa: S101 - garantizado por state_of
    until = grace_end(active)
    if scheduled is not None and scheduled.starts_on <= active.ends_on + timedelta(days=1):
        until = max(until, grace_end(scheduled))
    return until
