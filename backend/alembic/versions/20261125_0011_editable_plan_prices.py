"""Precios de plan editables (política §9; cambia BC-05).

Revision ID: 0011
Revises: 0010
Create Date: 2026-11-25

El precio de un plan y ciclo se puede actualizar: cada periodo guarda el precio con que se
registró (no cambia retroactivamente) y las renovaciones usan el vigente. Siguen inmutables el
plan y el ciclo del precio, el resto de la configuración del plan y sus entitlements.
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0011"
down_revision: str | None = "0010"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

FUNCTION = """
CREATE OR REPLACE FUNCTION commerce.reject_plan_config_change()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_TABLE_NAME = 'plans' THEN
        IF NEW.product_id IS DISTINCT FROM OLD.product_id OR NEW.code IS DISTINCT FROM OLD.code
            OR NEW.rank IS DISTINCT FROM OLD.rank OR NEW.currency IS DISTINCT FROM OLD.currency
            OR NEW.trial_days IS DISTINCT FROM OLD.trial_days THEN
            RAISE EXCEPTION 'plan configuration is immutable' USING ERRCODE = 'check_violation',
                CONSTRAINT = 'plans_config_immutable_chk';
        END IF;
        RETURN NEW;
    END IF;
    {prices}
    RAISE EXCEPTION '% of %.% is not allowed (plan configuration is immutable)',
        TG_OP, TG_TABLE_SCHEMA, TG_TABLE_NAME
        USING ERRCODE = 'check_violation', CONSTRAINT = 'plans_config_immutable_chk';
END;
$$
"""

EDITABLE_PRICE = """
    IF TG_TABLE_NAME = 'plan_prices' AND TG_OP = 'UPDATE'
        AND NEW.plan_id = OLD.plan_id AND NEW.billing_cycle = OLD.billing_cycle THEN
        RETURN NEW;
    END IF;
"""


def upgrade() -> None:
    op.execute(FUNCTION.replace("{prices}", EDITABLE_PRICE))


def downgrade() -> None:
    op.execute(FUNCTION.replace("{prices}", ""))
