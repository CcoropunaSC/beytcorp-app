"""Se retiran los estados de cierre: clientes y tenencias no se cierran, periodos no se cancelan.

Revision ID: 0010
Revises: 0009
Create Date: 2026-11-25

El acceso lo controla solo la vigencia (BC-09, BC-23): si un cliente se va, no renueva y pierde
el acceso al vencer su periodo.

- `crm.customers`: sin `status` ni `closed_at` (y sin el tipo `crm.customer_status`).
- `commerce.tenancies`: sin `status`, `closed_at` ni `close_reason` (y sin `tenancy_status`).
- `commerce.subscription_status`: sin `cancelled` (lo producía solo el cierre del cliente).

Se detiene si hay datos en esos estados. Downgrade: no se restauran.
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0010"
down_revision: str | None = "0009"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

SUBSCRIPTION_INDEXES = {
    "subscriptions_one_active_uq": "UNIQUE INDEX subscriptions_one_active_uq ON "
    "commerce.subscriptions (tenancy_id) WHERE status = 'active'",
    "subscriptions_one_scheduled_uq": "UNIQUE INDEX subscriptions_one_scheduled_uq ON "
    "commerce.subscriptions (tenancy_id) WHERE status = 'scheduled'",
    "subscriptions_due_idx": "INDEX subscriptions_due_idx ON commerce.subscriptions "
    "(status, ends_on) WHERE status = 'active'",
    "subscriptions_scheduled_idx": "INDEX subscriptions_scheduled_idx ON commerce.subscriptions "
    "(starts_on) WHERE status = 'scheduled'",
}


def _guard() -> None:
    op.execute(
        """
        DO $$
        BEGIN
            IF EXISTS (SELECT 1 FROM crm.customers WHERE status = 'closed')
               OR EXISTS (SELECT 1 FROM commerce.tenancies WHERE status = 'closed')
               OR EXISTS (SELECT 1 FROM commerce.subscriptions WHERE status = 'cancelled') THEN
                RAISE EXCEPTION 'Hay clientes o tenencias cerrados, o periodos cancelados: '
                    'revísalos antes de migrar.';
            END IF;
        END $$;
        """
    )


def _drop_customer_and_tenancy_states() -> None:
    op.execute("ALTER TABLE crm.customers DROP CONSTRAINT customers_closed_chk")
    op.execute("ALTER TABLE crm.customers DROP COLUMN closed_at, DROP COLUMN status")
    op.execute("DROP TYPE crm.customer_status")
    op.execute("ALTER TABLE commerce.tenancies DROP CONSTRAINT tenancies_closed_chk")
    op.execute(
        "ALTER TABLE commerce.tenancies "
        "DROP COLUMN closed_at, DROP COLUMN close_reason, DROP COLUMN status"
    )
    op.execute("DROP TYPE commerce.tenancy_status")


def _drop_cancelled_subscription_status() -> None:
    for name in SUBSCRIPTION_INDEXES:
        op.execute(f"DROP INDEX commerce.{name}")
    op.execute("ALTER TABLE commerce.subscriptions DROP CONSTRAINT subscriptions_ended_chk")
    op.execute("ALTER TABLE commerce.subscriptions DROP CONSTRAINT subscriptions_voided_chk")
    op.execute("ALTER TYPE commerce.subscription_status RENAME TO subscription_status_old")
    op.execute(
        "CREATE TYPE commerce.subscription_status AS ENUM "
        "('active', 'scheduled', 'replaced', 'expired', 'voided')"
    )
    op.execute(
        "ALTER TABLE commerce.subscriptions ALTER COLUMN status TYPE commerce.subscription_status "
        "USING status::text::commerce.subscription_status"
    )
    op.execute("DROP TYPE commerce.subscription_status_old")
    op.execute(
        "ALTER TABLE commerce.subscriptions ADD CONSTRAINT subscriptions_ended_chk CHECK ("
        "(status IN ('active', 'scheduled')) = (ended_at IS NULL))"
    )
    op.execute(
        "ALTER TABLE commerce.subscriptions ADD CONSTRAINT subscriptions_voided_chk CHECK ("
        "status <> 'voided' OR (ended_at IS NOT NULL AND cancel_reason IS NOT NULL))"
    )
    for ddl in SUBSCRIPTION_INDEXES.values():
        op.execute(f"CREATE {ddl}")


def upgrade() -> None:
    _guard()
    _drop_customer_and_tenancy_states()
    _drop_cancelled_subscription_status()


def downgrade() -> None:
    raise NotImplementedError("Los estados de cierre se retiraron; no se restauran.")
