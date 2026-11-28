"""Línea base: ejecuta .claude/db/schema.sql v1.0.0 sobre una base vacía.

Revision ID: 0001
Revises:
Create Date: 2026-11-14

schema.sql no se edita después de aplicarse en cualquier entorno. La huella SHA-256 lo hace
cumplir: si el archivo cambia, esta migración falla y el cambio debe ir en una migración nueva.
"""

import hashlib
from collections.abc import Sequence

from app.core.config import MigrationSettings
from app.core.migration_utils import execute_script

revision: str = "0001"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

SCHEMA_VERSION = "1.0.0"
SCHEMA_SHA256 = "480441b75e5148d29f7639b3e503ee006164f7ec2cb68486c19d9b157bb57444"


def upgrade() -> None:
    path = MigrationSettings().BASELINE_SCHEMA_PATH
    script = path.read_bytes()
    digest = hashlib.sha256(script).hexdigest()
    if digest != SCHEMA_SHA256:
        raise RuntimeError(
            f"{path} no coincide con la línea base {SCHEMA_VERSION} (sha256 {digest}). "
            "Si aún no se aplicó en ningún entorno, actualiza SCHEMA_SHA256; "
            "si ya se aplicó, revierte el archivo y crea una migración nueva."
        )
    execute_script(script.decode("utf-8"))


def downgrade() -> None:
    raise RuntimeError("La línea base no se revierte. Restaura un respaldo de la base.")
