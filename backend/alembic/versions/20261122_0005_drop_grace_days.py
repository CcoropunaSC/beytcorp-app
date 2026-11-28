"""Sin días de gracia: el acceso se suspende el día siguiente al fin del periodo.

Revision ID: 0005
Revises: 0004
Create Date: 2026-11-22

Se retira `commerce.subscriptions.grace_days` (y su CHECK). La regla de prueba deja de mirar la
gracia. La licencia que reciben los SaaS ya no trae `grace_days`: `access_until` es el fin del
periodo (o el del programado que le sigue sin hueco).

Downgrade: vuelve a crear la columna con 0 en todas las filas.
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0005"
down_revision: str | None = "0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TRIAL_WITHOUT_GRACE = (
    "(is_trial AND plan_price_id IS NULL AND price = 0) "
    "OR (NOT is_trial AND plan_price_id IS NOT NULL AND price > 0)"
)
TRIAL_WITH_GRACE = (
    "(is_trial AND plan_price_id IS NULL AND price = 0 AND grace_days = 0) "
    "OR (NOT is_trial AND plan_price_id IS NOT NULL AND price > 0)"
)


def upgrade() -> None:
    op.execute("ALTER TABLE commerce.subscriptions DROP CONSTRAINT subscriptions_trial_chk")
    op.execute("ALTER TABLE commerce.subscriptions DROP CONSTRAINT subscriptions_grace_chk")
    op.execute("ALTER TABLE commerce.subscriptions DROP COLUMN grace_days")
    op.execute(
        "ALTER TABLE commerce.subscriptions ADD CONSTRAINT subscriptions_trial_chk "
        f"CHECK ({TRIAL_WITHOUT_GRACE})"
    )


def downgrade() -> None:
    op.execute("ALTER TABLE commerce.subscriptions DROP CONSTRAINT subscriptions_trial_chk")
    op.execute(
        "ALTER TABLE commerce.subscriptions ADD COLUMN grace_days SMALLINT NOT NULL DEFAULT 0"
    )
    op.execute(
        "ALTER TABLE commerce.subscriptions ADD CONSTRAINT subscriptions_grace_chk "
        "CHECK (grace_days BETWEEN 0 AND 90)"
    )
    op.execute(
        "ALTER TABLE commerce.subscriptions ADD CONSTRAINT subscriptions_trial_chk "
        f"CHECK ({TRIAL_WITH_GRACE})"
    )
