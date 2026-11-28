"""La central ya no gestiona usuarios de los SaaS: se retira el administrador de la tenencia.

Revision ID: 0006
Revises: 0005
Create Date: 2026-11-23

Cada SaaS gestiona sus usuarios (en Ferrexie, el owner invita al administrador inicial por
correo). El evento `tenancy.provisioned` deja de llevar el administrador y su contraseña.

Downgrade: vuelve a crear las columnas con un valor de relleno en las filas existentes.
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0006"
down_revision: str | None = "0005"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("ALTER TABLE commerce.tenancies DROP COLUMN admin_email, DROP COLUMN admin_name")


def downgrade() -> None:
    op.execute(
        "ALTER TABLE commerce.tenancies "
        "ADD COLUMN admin_email VARCHAR(254) NOT NULL DEFAULT 'sin-admin@invalid', "
        "ADD COLUMN admin_name VARCHAR(150) NOT NULL DEFAULT 'Sin administrador'"
    )
    op.execute(
        "ALTER TABLE commerce.tenancies "
        "ALTER COLUMN admin_email DROP DEFAULT, ALTER COLUMN admin_name DROP DEFAULT"
    )
