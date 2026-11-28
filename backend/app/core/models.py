"""Base declarativa y mixins comunes de los modelos SQLAlchemy.

Los modelos mapean las tablas de la línea base `.claude/db/schema.sql`; la base es la fuente de
verdad. Los valores por defecto (`gen_random_uuid()`, `now()`) y `updated_at` (trigger
`trg_set_updated_at`) los pone PostgreSQL, por eso aquí se declaran como valores del servidor.
"""

from datetime import datetime
from enum import StrEnum
from uuid import UUID

from sqlalchemy import DateTime, FetchedValue, MetaData, func, text
from sqlalchemy.dialects.postgresql import ENUM
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

# Sufijos de nombres de restricciones, para migraciones nuevas.
NAMING_CONVENTION = {
    "ix": "%(table_name)s_%(column_0_N_name)s_idx",
    "uq": "%(table_name)s_%(column_0_N_name)s_uq",
    "ck": "%(table_name)s_%(constraint_name)s_chk",
    "fk": "%(table_name)s_%(column_0_N_name)s_fk",
    "pk": "%(table_name)s_pkey",
}


class Base(DeclarativeBase):
    metadata = MetaData(naming_convention=NAMING_CONVENTION)


class UUIDPrimaryKeyMixin:
    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=text("gen_random_uuid()"))


class TimestampMixin:
    # eager_defaults trae created_at/updated_at con RETURNING en el mismo flush; sin esto,
    # leerlos después dispara una carga perezosa que falla en AsyncSession (MissingGreenlet).
    __mapper_args__ = {"eager_defaults": True}

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), server_onupdate=FetchedValue()
    )


def pg_enum(enum_cls: type[StrEnum], name: str, schema: str) -> ENUM:
    """Enum nativo existente en la base. Persiste el valor, no el nombre del miembro."""
    return ENUM(
        enum_cls,
        name=name,
        schema=schema,
        create_type=False,
        values_callable=lambda members: [member.value for member in members],
    )
