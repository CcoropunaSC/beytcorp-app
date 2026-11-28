"""Cada empresa tiene un único usuario en el portal: su administrador (BC-21).

Revision ID: 0007
Revises: 0006
Create Date: 2026-11-25

- Índice único parcial `iam.users(customer_id)` para los usuarios del portal (el staff no tiene
  `customer_id`). Si una empresa ya tiene más de un usuario, la migración se detiene con la lista
  para que se decida cuál conservar.
- El portal ya no elimina usuarios: `beytcorp_app` pierde el `DELETE` que le dio la 0004.
"""

from collections.abc import Sequence

from alembic import op

from app.core.config import MigrationSettings

revision: str = "0007"
down_revision: str | None = "0006"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TABLES = "iam.users, iam.user_sessions, iam.idempotency_keys"


def upgrade() -> None:
    op.execute(
        """
        DO $$
        DECLARE duplicated TEXT;
        BEGIN
            SELECT string_agg(customer_id::text || ' (' || n || ' usuarios)', ', ')
              INTO duplicated
              FROM (
                  SELECT customer_id, count(*) AS n FROM iam.users
                   WHERE customer_id IS NOT NULL GROUP BY customer_id HAVING count(*) > 1
              ) AS d;
            IF duplicated IS NOT NULL THEN
                RAISE EXCEPTION 'Empresas con más de un usuario del portal: %. Deja solo uno '
                    'por empresa y vuelve a ejecutar la migración.', duplicated;
            END IF;
        END $$;
        """
    )
    op.execute(
        "CREATE UNIQUE INDEX users_one_per_customer_uq ON iam.users (customer_id) "
        "WHERE customer_id IS NOT NULL"
    )
    op.execute(f"REVOKE DELETE ON {TABLES} FROM {MigrationSettings().APP_DB_ROLE}")


def downgrade() -> None:
    op.execute(f"GRANT DELETE ON {TABLES} TO {MigrationSettings().APP_DB_ROLE}")
    op.execute("DROP INDEX iam.users_one_per_customer_uq")
