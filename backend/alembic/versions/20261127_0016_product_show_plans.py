"""Cada SaaS decide si la web muestra sus planes y precios.

Revision ID: 0016
Revises: 0015
Create Date: 2026-11-27

`catalog.products.show_plans` (por defecto TRUE, como hasta ahora). Con FALSE el catálogo público
no devuelve planes y la landing invita a cotizar. La visibilidad de cada plan (`is_public`) se
mantiene para ocultar planes sueltos.
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0016"
down_revision: str | None = "0015"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("ALTER TABLE catalog.products ADD COLUMN show_plans BOOLEAN NOT NULL DEFAULT TRUE")


def downgrade() -> None:
    op.execute("ALTER TABLE catalog.products DROP COLUMN show_plans")
