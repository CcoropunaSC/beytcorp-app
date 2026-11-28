"""Cálculos puros: periodos, prorrateo y orden comercial (BC-08, BC-12, BC-13)."""

from datetime import date
from decimal import Decimal

import pytest

from app.commerce.access import access_until, state_of
from app.commerce.billing import (
    PlanShape,
    add_months,
    order_violations,
    period_end,
    upgrade_amounts,
)
from app.commerce.models import BillingCycle, Subscription, SubscriptionState, SubscriptionStatus


@pytest.mark.parametrize(
    ("start", "cycle", "end"),
    [
        (date(2026, 1, 1), BillingCycle.MONTHLY, date(2026, 1, 31)),
        (date(2026, 1, 31), BillingCycle.MONTHLY, date(2026, 2, 27)),
        (date(2026, 3, 15), BillingCycle.QUARTERLY, date(2026, 6, 14)),
        (date(2026, 7, 1), BillingCycle.SEMIANNUAL, date(2026, 12, 31)),
        (date(2024, 2, 29), BillingCycle.ANNUAL, date(2025, 2, 27)),
    ],
)
def test_period_end(start: date, cycle: BillingCycle, end: date) -> None:
    assert period_end(start, cycle) == end


def test_add_months_clamps_to_last_day() -> None:
    assert add_months(date(2026, 1, 31), 1) == date(2026, 2, 28)


def test_upgrade_charges_the_difference_until_the_original_end() -> None:
    """Política §5.1: Basic anual (1200) a Pro anual (2400) a mitad de año: 183 de 365 días."""
    value, credit = upgrade_amounts(
        current_price=Decimal("1200"),
        current_starts_on=date(2026, 1, 1),
        ends_on=date(2026, 12, 31),
        new_cycle_price=Decimal("2400"),
        months=12,
        today=date(2026, 7, 2),
    )
    assert (value, credit) == (Decimal("1203.29"), Decimal("601.64"))
    assert value - credit == Decimal("601.65")
    # Un periodo ya prorrateado (otro upgrade) no distorsiona el valor del plan superior.
    value2, credit2 = upgrade_amounts(
        current_price=value,
        current_starts_on=date(2026, 7, 2),
        ends_on=date(2026, 12, 31),
        new_cycle_price=Decimal("4800"),
        months=12,
        today=date(2026, 7, 2),
    )
    assert credit2 == value and value2 == Decimal("2406.58")


def _shape(name: str, monthly: str) -> PlanShape:
    return PlanShape(name=name, prices={BillingCycle.MONTHLY: Decimal(monthly)})


def test_order_violations() -> None:
    low = _shape("Básico", "100")
    assert order_violations(_shape("Pro", "200"), low) == []
    problems = order_violations(_shape("Pro", "90"), low)
    assert len(problems) == 1 and "Básico" in problems[0]
    assert len(order_violations(_shape("Pro", "100"), low)) == 1  # mismo precio: no es superior


def _sub(ends: date, trial: bool = False, starts: date = date(2026, 1, 1)) -> Subscription:
    return Subscription(
        status=SubscriptionStatus.ACTIVE,
        starts_on=starts,
        ends_on=ends,
        is_trial=trial,
    )


def test_state_and_access_until_with_grace() -> None:
    """Política §4.3: 3 días fijos de gracia tras un periodo pagado; la prueba no tiene gracia."""
    today = date(2026, 1, 20)
    assert state_of(_sub(date(2026, 1, 20)), today) == SubscriptionState.ACTIVE
    assert state_of(_sub(date(2026, 1, 19)), today) == SubscriptionState.GRACE
    assert state_of(_sub(date(2026, 1, 17)), today) == SubscriptionState.GRACE  # 3.er día
    assert state_of(_sub(date(2026, 1, 16)), today) == SubscriptionState.NONE  # suspendida
    assert state_of(_sub(date(2026, 1, 25), trial=True), today) == SubscriptionState.TRIAL
    assert state_of(_sub(date(2026, 1, 19), trial=True), today) == SubscriptionState.NONE
    active = _sub(date(2026, 1, 31))
    assert access_until(active, None, today) == date(2026, 2, 3)  # fin + 3 días
    chained = _sub(date(2026, 2, 28), starts=date(2026, 2, 1))
    assert access_until(active, chained, today) == date(2026, 3, 3)
    assert access_until(_sub(date(2026, 1, 18)), None, today) == date(2026, 1, 21)
    assert access_until(None, None, today) is None
