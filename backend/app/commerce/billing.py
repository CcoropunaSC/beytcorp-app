"""Cálculos de suscripción sin acceso a datos: periodos, prorrateo y orden comercial.

- Periodo: empieza el día indicado y termina el día anterior al mismo día N meses después
  (1, 3, 6 o 12). Si ese día no existe (31 de enero + 1 mes), se usa el último día del mes.
- Upgrade (BC-12, política §5.1): plan de mayor orden, desde hoy y **hasta el vencimiento
  original**, con el mismo ciclo. Se cobra la diferencia entre el valor del plan superior y el
  valor no consumido del actual por los días que quedan (hoy incluido).
- Downgrade (BC-13, política §5.2): no es un cambio; se elige el plan menor al renovar.
- Orden comercial (BC-08): el superior cuesta más en cada ciclo común y no da menos.
"""

import calendar
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import date, timedelta
from decimal import Decimal

from app.commerce.models import BillingCycle, SubscriptionChange
from app.shared.money import round_amount

CYCLE_LABELS = {
    BillingCycle.MONTHLY: "mensual",
    BillingCycle.QUARTERLY: "trimestral",
    BillingCycle.SEMIANNUAL: "semestral",
    BillingCycle.ANNUAL: "anual",
}


def add_months(day: date, months: int) -> date:
    month_index = day.month - 1 + months
    year, month = day.year + month_index // 12, month_index % 12 + 1
    last_day = calendar.monthrange(year, month)[1]
    return date(year, month, min(day.day, last_day))


def period_end(starts_on: date, cycle: BillingCycle) -> date:
    """Último día cubierto por un periodo que empieza en `starts_on`."""
    return add_months(starts_on, cycle.months) - timedelta(days=1)


def trial_end(starts_on: date, trial_days: int) -> date:
    """Último día de una prueba de `trial_days` días (BC-14)."""
    return starts_on + timedelta(days=trial_days - 1)


def _days(start: date, end: date) -> int:
    return (end - start).days + 1


def upgrade_amounts(
    *,
    current_price: Decimal,
    current_starts_on: date,
    ends_on: date,
    new_cycle_price: Decimal,
    months: int,
    today: date,
) -> tuple[Decimal, Decimal]:
    """(valor del plan superior, crédito del actual) por los días que quedan, hoy incluido.

    - Crédito: lo pagado por el periodo actual por días que quedan entre días del periodo.
    - Valor nuevo: precio del ciclo del plan superior por días que quedan entre días de un ciclo
      completo que termina en el mismo vencimiento (un periodo ya prorrateado no lo distorsiona).
    """
    remaining = max(0, _days(today, ends_on))
    cycle_start = add_months(ends_on + timedelta(days=1), -months)
    credit = round_amount(current_price * remaining / _days(current_starts_on, ends_on))
    value = round_amount(new_cycle_price * remaining / _days(cycle_start, ends_on))
    return value, credit


def classify_change(current_rank: int, new_rank: int) -> SubscriptionChange:
    return SubscriptionChange.UPGRADE if new_rank > current_rank else SubscriptionChange.DOWNGRADE


@dataclass(frozen=True, slots=True)
class PlanShape:
    """Lo que compara el orden comercial: nombre y precio por ciclo."""

    name: str
    prices: Mapping[BillingCycle, Decimal]


def order_violations(high: PlanShape, low: PlanShape) -> list[str]:
    """Motivos por los que `high` no es superior a `low` (lista vacía si lo es)."""
    return [
        f"el precio {CYCLE_LABELS[cycle]} debe ser mayor que en «{low.name}»"
        for cycle, low_price in low.prices.items()
        if cycle in high.prices and high.prices[cycle] <= low_price
    ]
