"""Redondeo de dinero con Decimal. Nunca float."""

from decimal import ROUND_HALF_UP, Decimal

AMOUNT_STEP = Decimal("0.01")  # NUMERIC(12,2)


def round_amount(value: Decimal) -> Decimal:
    return value.quantize(AMOUNT_STEP, rounding=ROUND_HALF_UP)
