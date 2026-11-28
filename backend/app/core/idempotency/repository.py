"""SQL de `iam.idempotency_keys`. Funciona con la sesión del portal (RLS) y con la del staff."""

from datetime import datetime
from typing import Any
from uuid import UUID

from sqlalchemy import func, null, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.idempotency.models import IdempotencyKey


async def claim(
    session: AsyncSession,
    *,
    user_id: UUID,
    customer_id: UUID | None,
    key: str,
    method: str,
    path: str,
    request_hash: str,
    now: datetime,
    expires_at: datetime,
) -> UUID | None:
    """Reserva la clave para esta transacción y devuelve su id, o None si ya existe vigente.

    Si otra transacción insertó la misma clave y no ha terminado, PostgreSQL espera a que
    confirme o revierta (índice único). Una clave vencida se reutiliza sobrescribiendo la fila.
    """
    values = insert(IdempotencyKey).values(
        user_id=user_id,
        customer_id=customer_id,
        idempotency_key=key,
        request_method=method,
        request_path=path,
        request_hash=request_hash,
        created_at=now,
        expires_at=expires_at,
    )
    stmt = values.on_conflict_do_update(
        constraint="idempotency_keys_user_key_uq",
        set_={
            "request_method": values.excluded.request_method,
            "request_path": values.excluded.request_path,
            "request_hash": values.excluded.request_hash,
            "response_status": null(),
            "response_body": null(),
            "completed_at": null(),
            "created_at": values.excluded.created_at,
            "expires_at": values.excluded.expires_at,
        },
        where=IdempotencyKey.expires_at <= now,
    ).returning(IdempotencyKey.id)
    result: UUID | None = await session.scalar(stmt)
    return result


async def get(session: AsyncSession, user_id: UUID, key: str) -> IdempotencyKey | None:
    found: IdempotencyKey | None = await session.scalar(
        select(IdempotencyKey).where(
            IdempotencyKey.user_id == user_id, IdempotencyKey.idempotency_key == key
        )
    )
    return found


async def complete(
    session: AsyncSession, key_id: UUID, *, status: int, body: Any | None, now: datetime
) -> None:
    await session.execute(
        update(IdempotencyKey)
        .where(IdempotencyKey.id == key_id)
        .values(
            response_status=status,
            response_body=body if body is not None else null(),
            completed_at=now,
        )
    )


async def get_lock_timeout(session: AsyncSession) -> str:
    value = await session.scalar(select(func.current_setting("lock_timeout")))
    return str(value)


async def set_lock_timeout(session: AsyncSession, value: str) -> None:
    """Equivale a `SET LOCAL lock_timeout`: se descarta al terminar la transacción."""
    await session.execute(select(func.set_config("lock_timeout", value, True)))
