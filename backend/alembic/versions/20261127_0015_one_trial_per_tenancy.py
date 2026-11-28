"""Una sola prueba por tenencia (BC-14), también si se anuló.

Revision ID: 0015
Revises: 0014
Create Date: 2026-11-27

La prueba solo se otorga al crear la tenencia. Al subir de plan durante la prueba, el plan
superior empieza pagado desde hoy: nunca abre otra prueba aunque tenga días de prueba. Este
índice lo garantiza en la base (un cliente tiene a lo más una tenencia por SaaS, así que tampoco
toma dos pruebas del mismo SaaS).
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0015"
down_revision: str | None = "0014"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        "CREATE UNIQUE INDEX subscriptions_one_trial_per_tenancy_uq "
        "ON commerce.subscriptions (tenancy_id) WHERE is_trial"
    )


def downgrade() -> None:
    op.execute("DROP INDEX commerce.subscriptions_one_trial_per_tenancy_uq")
