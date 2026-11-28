"""Entorno async de Alembic. Migra con el rol dueño de la base (MIGRATIONS_DATABASE_URL).

`--autogenerate` sirve solo como borrador: los modelos no declaran triggers, políticas RLS ni
CHECK de schema.sql, así que toda migración se revisa y se completa a mano.
"""

import asyncio
from logging.config import fileConfig

from alembic import context
from sqlalchemy import pool
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import create_async_engine

from app.core.config import MigrationSettings
from app.models import Base

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

settings = MigrationSettings()
target_metadata = Base.metadata
SCHEMAS = {"ref", "iam", "crm", "catalog", "commerce", "integration", "audit"}


def _include_name(name: str | None, type_: str, parent_names: object) -> bool:
    return name in SCHEMAS if type_ == "schema" else True


def _configure(connection: Connection | None = None, url: str | None = None) -> None:
    context.configure(
        connection=connection,
        url=url,
        target_metadata=target_metadata,
        include_schemas=True,
        include_name=_include_name,
        version_table_schema="public",
        compare_type=True,
        transaction_per_migration=True,
    )


def run_migrations_offline() -> None:
    _configure(url=settings.MIGRATIONS_DATABASE_URL.get_secret_value())
    with context.begin_transaction():
        context.run_migrations()


def _run_sync(connection: Connection) -> None:
    _configure(connection=connection)
    with context.begin_transaction():
        context.run_migrations()


async def run_migrations_online() -> None:
    engine = create_async_engine(
        settings.MIGRATIONS_DATABASE_URL.get_secret_value(), poolclass=pool.NullPool
    )
    async with engine.connect() as connection:
        await connection.run_sync(_run_sync)
    await engine.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    asyncio.run(run_migrations_online())
