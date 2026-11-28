"""Se retiran los pedidos del portal y los reportes de pago (BC-16).

Revision ID: 0009
Revises: 0008
Create Date: 2026-11-25

Las renovaciones y cambios de plan se coordinan fuera del sistema y los registra el owner en la
consola con el pago recibido. Más adelante, una pasarela permitirá que la empresa se suscriba
sola (`payments.source = 'gateway'`, ya preparado).

- `commerce.payments` pierde `payment_report_id`; el origen solo puede ser `manual` o `gateway`.
- Se eliminan `commerce.payment_reports`, `commerce.orders`, su secuencia y sus tipos.

Downgrade: no se restauran (los datos de pedidos se descartan).
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0009"
down_revision: str | None = "0008"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        """
        DO $$
        BEGIN
            IF EXISTS (SELECT 1 FROM commerce.payments WHERE source = 'portal_report') THEN
                RAISE EXCEPTION 'Hay pagos con origen portal_report: revísalos antes de migrar.';
            END IF;
        END $$;
        """
    )
    op.execute("ALTER TABLE commerce.payments DROP CONSTRAINT payments_source_chk")
    op.execute("ALTER TABLE commerce.payments DROP COLUMN payment_report_id")
    op.execute(
        "ALTER TABLE commerce.payments ADD CONSTRAINT payments_source_chk CHECK ("
        "(source = 'manual' AND recorded_by IS NOT NULL AND gateway_provider IS NULL) "
        "OR (source = 'gateway' AND gateway_provider IS NOT NULL "
        "AND gateway_reference IS NOT NULL))"
    )
    op.execute("DROP TABLE commerce.payment_reports")
    op.execute("DROP TABLE commerce.orders")
    op.execute("DROP SEQUENCE commerce.order_number_seq")
    op.execute("DROP TYPE commerce.payment_report_status")
    op.execute("DROP TYPE commerce.order_status")
    op.execute("DROP TYPE commerce.order_kind")


def downgrade() -> None:
    raise NotImplementedError("Los pedidos del portal se retiraron; no se restauran.")
