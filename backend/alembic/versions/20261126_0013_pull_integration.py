"""Integración por consulta: se retiran webhooks, eventos, consumo y features.

Revision ID: 0013
Revises: 0012
Create Date: 2026-11-26

La central ya no se conecta a ningún SaaS: cada SaaS consulta su licencia con su API key
(`contracts/integration.md`). Los límites de cada plan los define cada SaaS según el código del
plan; el consumo lo ve el cliente en cada SaaS.

- Se eliminan `integration.events` y su tipo `event_status` (outbox de webhooks).
- Se elimina `integration.usage_reports` (consumo reportado por los SaaS).
- Se eliminan `commerce.plan_entitlements`, `catalog.features`, su trigger y el tipo
  `feature_kind`.
- `integration.product_credentials` conserva solo la API key (sin URL ni secreto de webhook).

Downgrade: no se restauran (los eventos, el consumo y los límites por plan se descartan).
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0013"
down_revision: str | None = "0012"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("DROP TABLE integration.events")
    op.execute("DROP TYPE integration.event_status")
    op.execute("DROP TABLE integration.usage_reports")
    op.execute("DROP TABLE commerce.plan_entitlements")
    op.execute("DROP TABLE catalog.features")
    op.execute("DROP FUNCTION catalog.reject_feature_identity_change()")
    op.execute("DROP TYPE catalog.feature_kind")
    op.execute(
        "ALTER TABLE integration.product_credentials "
        "DROP COLUMN webhook_url, DROP COLUMN webhook_secret, "
        "DROP COLUMN webhook_key_version, DROP COLUMN secret_rotated_at"
    )


def downgrade() -> None:
    raise NotImplementedError("Los webhooks, el consumo y las features se retiraron.")
