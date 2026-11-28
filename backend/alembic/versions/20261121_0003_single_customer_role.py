"""Un solo rol para los usuarios del cliente: Administrador (`customer_admin`).

Revision ID: 0003
Revises: 0002
Create Date: 2026-11-21

- Se retira `customer_member` (Consulta) de `iam.user_role`. Los usuarios que lo tuvieran pasan
  a `customer_admin`. PostgreSQL no quita valores de un enum: se recrea el tipo.
- El staff (owner) puede eliminar usuarios del portal sin referencias (`DELETE` en `iam.users`);
  el servicio borra antes sus sesiones e idempotencia y rechaza los que tienen actividad.

Downgrade: vuelve a agregar `customer_member` (sin usuarios) y quita el permiso de borrado.
"""

from collections.abc import Sequence

from alembic import op

from app.core.config import MigrationSettings

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def _recreate_role_type(values: str) -> None:
    # El trigger y el CHECK dependen de la columna: se quitan y se vuelven a crear iguales.
    op.execute("DROP TRIGGER trg_users_keep_customer_admin ON iam.users")
    op.execute("ALTER TABLE iam.users DROP CONSTRAINT users_scope_chk")
    op.execute("ALTER TYPE iam.user_role RENAME TO user_role_old")
    op.execute(f"CREATE TYPE iam.user_role AS ENUM ({values})")
    op.execute(
        "ALTER TABLE iam.users ALTER COLUMN role TYPE iam.user_role USING role::text::iam.user_role"
    )
    op.execute("DROP TYPE iam.user_role_old")
    op.execute(
        "ALTER TABLE iam.users ADD CONSTRAINT users_scope_chk "
        "CHECK ((role = 'owner') = (customer_id IS NULL))"
    )
    op.execute(
        "CREATE TRIGGER trg_users_keep_customer_admin "
        "BEFORE UPDATE OF role, is_active ON iam.users "
        "FOR EACH ROW EXECUTE FUNCTION iam.keep_active_customer_admin()"
    )


def upgrade() -> None:
    staff = MigrationSettings().STAFF_DB_ROLE
    op.execute("UPDATE iam.users SET role = 'customer_admin' WHERE role = 'customer_member'")
    _recreate_role_type("'owner', 'customer_admin'")
    op.execute(f"GRANT DELETE ON iam.users TO {staff}")


def downgrade() -> None:
    staff = MigrationSettings().STAFF_DB_ROLE
    op.execute(f"REVOKE DELETE ON iam.users FROM {staff}")
    _recreate_role_type("'owner', 'customer_admin', 'customer_member'")
