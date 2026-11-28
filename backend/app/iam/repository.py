"""Consultas de `iam.users`, `iam.user_sessions` e `iam.login_attempts`.

Estas tablas no tienen RLS (el login ocurre antes de conocer el cliente); cada consulta filtra
por clave exacta (id, hash o correo) o por `customer_id` explícito.
"""

from datetime import datetime
from uuid import UUID

from sqlalchemy import Select, func, or_, select, text, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.iam.models import LoginAttempt, SessionRevokedReason, User, UserRole, UserSession
from app.shared.pagination import PageQuery, SortSpec, paginate_offset
from app.shared.search import folded
from app.shared.validators import escape_like


async def get_by_id(session: AsyncSession, user_id: UUID) -> User | None:
    return await session.get(User, user_id)


async def get_by_email(session: AsyncSession, email: str) -> User | None:
    # Usa el índice único users_email_uq sobre lower(email).
    result = await session.execute(select(User).where(func.lower(User.email) == email.lower()))
    return result.scalar_one_or_none()


async def get_session_with_user(
    session: AsyncSession, session_id: UUID, user_id: UUID
) -> tuple[UserSession, User] | None:
    result = await session.execute(
        select(UserSession, User)
        .join(User, User.id == UserSession.user_id)
        .where(UserSession.id == session_id, UserSession.user_id == user_id)
    )
    row = result.one_or_none()
    return (row[0], row[1]) if row else None


async def get_session_by_refresh_hash(session: AsyncSession, token_hash: str) -> UserSession | None:
    """Bloquea la fila: dos refrescos simultáneos del mismo token se atienden de a uno."""
    result = await session.execute(
        select(UserSession).where(UserSession.refresh_token_hash == token_hash).with_for_update()
    )
    return result.scalar_one_or_none()


async def get_session_by_previous_hash(
    session: AsyncSession, token_hash: str
) -> UserSession | None:
    # Sin FOR UPDATE: si hay reutilización, la revocación corre en otra transacción y
    # quedaría esperando este bloqueo.
    result = await session.execute(
        select(UserSession).where(UserSession.previous_refresh_token_hash == token_hash)
    )
    return result.scalar_one_or_none()


async def count_failures_by_email(session: AsyncSession, email: str, since: datetime) -> int:
    """Fallos desde `since` posteriores al último acceso correcto de ese correo."""
    last_success = (
        select(func.max(LoginAttempt.attempted_at))
        .where(
            LoginAttempt.email == email, LoginAttempt.succeeded, LoginAttempt.attempted_at >= since
        )
        .scalar_subquery()
    )
    result = await session.execute(
        select(func.count()).where(
            LoginAttempt.email == email,
            LoginAttempt.succeeded.is_(False),
            LoginAttempt.attempted_at >= func.coalesce(last_success, since),
        )
    )
    return int(result.scalar_one())


async def count_failures_by_ip(session: AsyncSession, ip_address: str, since: datetime) -> int:
    result = await session.execute(
        select(func.count()).where(
            LoginAttempt.ip_address == ip_address,
            LoginAttempt.succeeded.is_(False),
            LoginAttempt.attempted_at >= since,
        )
    )
    return int(result.scalar_one())


# --- Usuarios de un cliente o del staff ----------------------------------------------------
# iam.users no tiene RLS: toda consulta de esta sección filtra el ámbito explícitamente.


async def lock_customer_users(session: AsyncSession, customer_id: UUID) -> None:
    """Serializa altas y cambios de admins del cliente hasta el fin de la transacción. Misma
    clave que el trigger trg_users_keep_customer_admin (BC-02)."""
    await session.execute(
        text("SELECT pg_advisory_xact_lock(hashtextextended(:key, 0))"),
        {"key": f"customer_users:{customer_id}"},
    )


def _scoped(query: Select[User], customer_id: UUID | None) -> Select[User]:
    """`customer_id` None = usuarios del staff."""
    if customer_id is None:
        return query.where(User.customer_id.is_(None))
    return query.where(User.customer_id == customer_id)


async def get_scoped_user(
    session: AsyncSession, customer_id: UUID | None, user_id: UUID, *, for_update: bool = False
) -> User | None:
    query = _scoped(select(User).where(User.id == user_id), customer_id)
    if for_update:
        query = query.with_for_update()
    return (await session.execute(query)).scalar_one_or_none()


USER_SORT = SortSpec(
    {
        "name": folded(User.full_name),
        "email": func.lower(User.email),
        "role": User.role,
        "is_active": User.is_active,
        "last_login_at": User.last_login_at,
        "created_at": User.created_at,
    },
    default="-created_at",
    tiebreak=User.id,
)


async def list_scoped_users(
    session: AsyncSession,
    customer_id: UUID | None,
    params: PageQuery,
    *,
    search: str | None,
    role: UserRole | None,
    is_active: bool | None,
) -> tuple[list[User], int]:
    query = _scoped(select(User), customer_id)
    if role is not None:
        query = query.where(User.role == role)
    if is_active is not None:
        query = query.where(User.is_active.is_(is_active))
    if search:
        pattern = f"%{escape_like(search)}%"
        query = query.where(
            or_(User.full_name.ilike(pattern, escape="\\"), User.email.ilike(pattern, escape="\\"))
        )
    rows, total = await paginate_offset(session, query, USER_SORT, params)
    return [row[0] for row in rows], total


async def count_other_active_admins(session: AsyncSession, customer_id: UUID, user_id: UUID) -> int:
    result = await session.execute(
        select(func.count()).where(
            User.customer_id == customer_id,
            User.role == UserRole.CUSTOMER_ADMIN,
            User.is_active,
            User.id != user_id,
        )
    )
    return int(result.scalar_one())


async def revoke_user_sessions(
    session: AsyncSession,
    user_id: UUID,
    reason: SessionRevokedReason,
    now: datetime,
    *,
    except_session_id: UUID | None = None,
) -> None:
    query = update(UserSession).where(
        UserSession.user_id == user_id, UserSession.revoked_at.is_(None)
    )
    if except_session_id is not None:
        query = query.where(UserSession.id != except_session_id)
    await session.execute(query.values(revoked_at=now, revoked_reason=reason))
