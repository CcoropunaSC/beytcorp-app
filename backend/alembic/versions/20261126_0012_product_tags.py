"""El rubro del SaaS pasa a ser una lista de tags (texto separado por comas).

Revision ID: 0012
Revises: 0011
Create Date: 2026-11-26

`catalog.products.sector_label VARCHAR(40)` → `tags VARCHAR(300)`: tags separados por coma
("Ferreterías, Retail"). La API los expone como lista y los normaliza al guardar. El rubro
actual queda como primer tag.
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0012"
down_revision: str | None = "0011"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("ALTER TABLE catalog.products RENAME COLUMN sector_label TO tags")
    op.execute("ALTER TABLE catalog.products ALTER COLUMN tags TYPE VARCHAR(300)")


def downgrade() -> None:
    op.execute(
        "UPDATE catalog.products SET tags = left(split_part(tags, ',', 1), 40) "
        "WHERE tags IS NOT NULL"
    )
    op.execute("ALTER TABLE catalog.products ALTER COLUMN tags TYPE VARCHAR(40)")
    op.execute("ALTER TABLE catalog.products RENAME COLUMN tags TO sector_label")
