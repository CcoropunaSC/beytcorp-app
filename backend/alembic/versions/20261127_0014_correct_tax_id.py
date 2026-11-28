"""El documento del cliente se puede corregir mientras ningún SaaS lo haya recibido (BC-01).

Revision ID: 0014
Revises: 0013
Create Date: 2026-11-27

Un cliente registrado con un documento equivocado se corrige en la consola
(`PUT /admin/customers/{id}/tax-id`, con motivo). Una vez que un SaaS consultó la licencia de
alguna de sus tenencias (`commerce.tenancies.provisioned_at`), el SaaS ya creó la empresa con ese
documento y no se cambia: el trigger lo rechaza también fuera de la API.

Downgrade: elimina el trigger (la API vuelve a ser la única defensa).
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0014"
down_revision: str | None = "0013"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        """
        CREATE FUNCTION crm.reject_received_tax_id_change()
        RETURNS TRIGGER
        LANGUAGE plpgsql
        AS $$
        BEGIN
            IF (NEW.tax_id_type, NEW.tax_id) IS DISTINCT FROM (OLD.tax_id_type, OLD.tax_id)
               AND EXISTS (
                   SELECT 1 FROM commerce.tenancies
                   WHERE customer_id = OLD.id AND provisioned_at IS NOT NULL
               ) THEN
                RAISE EXCEPTION 'tax id of a customer already received by a SaaS is immutable'
                    USING ERRCODE = 'check_violation',
                          CONSTRAINT = 'customers_tax_id_received_chk';
            END IF;
            RETURN NEW;
        END;
        $$
        """
    )
    op.execute(
        "CREATE TRIGGER trg_customers_tax_id_received BEFORE UPDATE ON crm.customers "
        "FOR EACH ROW EXECUTE FUNCTION crm.reject_received_tax_id_change()"
    )


def downgrade() -> None:
    op.execute("DROP TRIGGER trg_customers_tax_id_received ON crm.customers")
    op.execute("DROP FUNCTION crm.reject_received_tax_id_change()")
