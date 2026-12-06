"""Motores async, sesiones y fijación del cliente por transacción.

Regla transaccional: una petición = una transacción. La dependencia hace commit al terminar el
endpoint y antes de enviar la respuesta, así un error de integridad de la base se devuelve al
cliente como 409 en lugar de perderse.

Dos roles de base de datos:
- `beytcorp_app` (`get_session`): portal, catálogo público y autenticación. Sin BYPASSRLS; el
  portal fija `app.customer_id` y RLS impide leer datos de otro cliente.
- `beytcorp_staff` (`get_staff_session`): backoffice, integración con los SaaS y procesos.
  BYPASSRLS; cada cambio se audita.
"""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from functools import lru_cache
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.pool import NullPool

from app.core.config import get_settings


def _create_engine(url: str, application_name: str, pool_size: int) -> AsyncEngine:
    settings = get_settings()
    connect_args = {"server_settings": {"application_name": application_name, "timezone": "UTC"}}
    if settings.DB_NULL_POOL:
        # Vercel: sin pool; cada petición abre su conexión y la cierra al terminar.
        return create_async_engine(
            url, echo=settings.DB_ECHO, poolclass=NullPool, connect_args=connect_args
        )
    return create_async_engine(
        url,
        echo=settings.DB_ECHO,
        pool_size=pool_size,
        max_overflow=settings.DB_MAX_OVERFLOW,
        pool_pre_ping=settings.DB_POOL_PRE_PING,
        connect_args=connect_args,
    )


@lru_cache
def get_engine() -> AsyncEngine:
    settings = get_settings()
    return _create_engine(
        settings.DATABASE_URL.get_secret_value(), "beytcorp-api", settings.DB_POOL_SIZE
    )


@lru_cache
def get_staff_engine() -> AsyncEngine:
    settings = get_settings()
    return _create_engine(
        settings.STAFF_DATABASE_URL.get_secret_value(), "beytcorp-staff", settings.DB_POOL_SIZE
    )


@lru_cache
def get_sessionmaker() -> async_sessionmaker[AsyncSession]:
    return async_sessionmaker(get_engine(), expire_on_commit=False, autoflush=False)


@lru_cache
def get_staff_sessionmaker() -> async_sessionmaker[AsyncSession]:
    return async_sessionmaker(get_staff_engine(), expire_on_commit=False, autoflush=False)


@asynccontextmanager
async def _transaction(maker: async_sessionmaker[AsyncSession]) -> AsyncIterator[AsyncSession]:
    async with maker() as session:
        try:
            yield session
            await session.commit()
        except BaseException:
            await session.rollback()
            raise


async def get_session() -> AsyncIterator[AsyncSession]:
    """Sesión de la petición con el rol de la API. `Depends(get_session, scope="function")`."""
    async with _transaction(get_sessionmaker()) as session:
        yield session


async def get_staff_session() -> AsyncIterator[AsyncSession]:
    """Sesión con el rol del staff. No usar directamente: ver `app.iam.dependencies`."""
    async with _transaction(get_staff_sessionmaker()) as session:
        yield session


async def set_customer(session: AsyncSession, customer_id: UUID) -> None:
    """Fija `app.customer_id` solo para la transacción en curso (equivale a SET LOCAL).

    Las políticas RLS de schema.sql leen este valor; al terminar la transacción se descarta, así
    una conexión reutilizada por el pool nunca conserva el cliente anterior.
    """
    await session.execute(select(func.set_config("app.customer_id", str(customer_id), True)))


async def dispose_engine() -> None:
    for factory in (get_engine, get_staff_engine):
        if factory.cache_info().currsize:
            await factory().dispose()
