"""El administrador del portal puede eliminar usuarios de su organización sin actividad.

Revision ID: 0004
Revises: 0003
Create Date: 2026-11-21

`beytcorp_app` (portal) recibe `DELETE` en `iam.users` y en sus sesiones e idempotencia, que
se borran con el usuario. El servicio limita el borrado a usuarios de la misma organización,
sin actividad, que no sean el propio ni el último administrador activo.
"""

from collections.abc import Sequence

from alembic import op

from app.core.config import MigrationSettings

revision: str = "0004"
down_revision: str | None = "0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TABLES = "iam.users, iam.user_sessions, iam.idempotency_keys"


def upgrade() -> None:
    op.execute(f"GRANT DELETE ON {TABLES} TO {MigrationSettings().APP_DB_ROLE}")


def downgrade() -> None:
    op.execute(f"REVOKE DELETE ON {TABLES} FROM {MigrationSettings().APP_DB_ROLE}")
