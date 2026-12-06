"""Las capturas de los SaaS solo pueden ser URLs https:// (bucket de Cloudflare R2).

Revision ID: 0017
Revises: 0016
Create Date: 2026-12-06

Antes `product_screenshots_url_chk` aceptaba también rutas del sitio (`/images/…`, las capturas de
ejemplo del seed) y `http://` (imágenes servidas por la API en desarrollo). Ya no existen: las
capturas se suben a R2 desde la consola y la API solo acepta https://. Esta migración borra las
filas que no cumplen (la landing muestra una portada genérica a los SaaS sin capturas) y deja la
regla también en la base de datos.

El downgrade restaura la regla anterior, pero no las filas borradas.
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0017"
down_revision: str | None = "0016"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("DELETE FROM catalog.product_screenshots WHERE image_url !~ '^https://'")
    op.execute(
        "ALTER TABLE catalog.product_screenshots DROP CONSTRAINT product_screenshots_url_chk"
    )
    op.execute(
        "ALTER TABLE catalog.product_screenshots ADD CONSTRAINT product_screenshots_url_chk "
        "CHECK (image_url ~ '^https://')"
    )


def downgrade() -> None:
    op.execute(
        "ALTER TABLE catalog.product_screenshots DROP CONSTRAINT product_screenshots_url_chk"
    )
    op.execute(
        "ALTER TABLE catalog.product_screenshots ADD CONSTRAINT product_screenshots_url_chk "
        "CHECK (image_url ~ '^(https?://|/)')"
    )
