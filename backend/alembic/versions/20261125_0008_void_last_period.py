"""Periodo anulado (BC-23): estado `voided` con su motivo; nada se borra.

Revision ID: 0008
Revises: 0007
Create Date: 2026-11-25

El último periodo registrado por error, si aún no se consumió, se anula: queda en el historial
como "Anulado" con la fecha y el motivo, y su pago (append-only, no cambia) deja de contar como
cobrado. `ADD VALUE` va fuera de la transacción: el valor nuevo no se puede usar en la misma.
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0008"
down_revision: str | None = "0007"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.get_context().autocommit_block():
        op.execute("ALTER TYPE commerce.subscription_status ADD VALUE IF NOT EXISTS 'voided'")
    op.execute(
        "ALTER TABLE commerce.subscriptions ADD CONSTRAINT subscriptions_voided_chk CHECK ("
        "status <> 'voided' OR (ended_at IS NOT NULL AND cancel_reason IS NOT NULL))"
    )


def downgrade() -> None:
    # PostgreSQL no quita valores de un enum: los anulados vuelven a "cancelados".
    op.execute("ALTER TABLE commerce.subscriptions DROP CONSTRAINT subscriptions_voided_chk")
    op.execute("UPDATE commerce.subscriptions SET status = 'cancelled' WHERE status = 'voided'")
