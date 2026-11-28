"""Inicio de sesión, refresco rotativo, cierre de sesión y cambio de contraseña.

Mismo diseño que ferrexie. Login y refresco de un usuario del portal exigen que su organización
no esté cerrada (`app.iam.access`, BC-01); el staff no tiene cliente.

Algunos efectos deben quedar guardados aunque la petición termine en error (y su transacción
se revierta): el registro de un intento fallido y la revocación por reutilización de un token.
Esos se escriben en una transacción propia con `_in_own_transaction`.
"""

import logging
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from datetime import datetime, timedelta
from ipaddress import ip_address
from uuid import UUID

from sqlalchemy import update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_sessionmaker
from app.core.errors import (
    AppError,
    AuthenticationError,
    InvalidInputError,
    NotFoundError,
    TooManyRequestsError,
)
from app.core.security import (
    DUMMY_PASSWORD_HASH,
    SESSION_EXPIRED,
    create_access_token,
    hash_password,
    hash_refresh_token,
    new_refresh_token,
    password_needs_rehash,
    verify_password,
)
from app.iam import access, repository
from app.iam.models import LoginAttempt, SessionRevokedReason, User, UserSession
from app.shared.clock import Clock

logger = logging.getLogger(__name__)

INVALID_CREDENTIALS = "Correo o contraseña incorrectos."
USER_DISABLED = "Tu usuario está desactivado. Consulta con el administrador de tu cuenta."
TOO_MANY_ATTEMPTS = "Demasiados intentos fallidos. Espera unos minutos e intenta nuevamente."

# Dos refrescos casi simultáneos del mismo token (p. ej. dos pestañas) no son un robo:
# dentro de esta ventana se rechaza el segundo sin revocar la sesión.
REFRESH_RACE_GRACE = timedelta(seconds=10)


@dataclass(frozen=True, slots=True)
class ClientInfo:
    ip: str | None  # validada como dirección IP
    user_agent: str | None

    @classmethod
    def from_raw(cls, host: str | None, user_agent: str | None) -> "ClientInfo":
        try:
            ip = str(ip_address(host)) if host else None
        except ValueError:
            ip = None
        return cls(ip=ip, user_agent=user_agent[:255] if user_agent else None)


@dataclass(frozen=True, slots=True)
class IssuedTokens:
    access_token: str
    expires_in: int
    refresh_token: str
    refresh_expires_at: datetime
    user: User


async def login(
    session: AsyncSession, clock: Clock, email: str, password: str, client: ClientInfo
) -> IssuedTokens:
    email = email.strip().lower()
    now = clock.now()
    await _ensure_not_locked(session, now, email, client.ip)

    user = await repository.get_by_email(session, email)
    password_ok = await verify_password(
        password, user.password_hash if user else DUMMY_PASSWORD_HASH
    )
    if user is None or not password_ok:
        await _record_failure(email, client.ip, now)
        raise AuthenticationError(INVALID_CREDENTIALS, code="invalid_credentials")
    if not user.is_active:
        await _record_failure(email, client.ip, now)
        raise AuthenticationError(USER_DISABLED, code="user_disabled")
    if user.customer_id is not None:  # el staff no tiene cliente
        await _ensure_customer_access(session, user.customer_id)

    if password_needs_rehash(user.password_hash):
        user.password_hash = await hash_password(password)
    user.last_login_at = now
    session.add(LoginAttempt(email=email, ip_address=client.ip, succeeded=True, attempted_at=now))

    settings = get_settings()
    refresh_token = new_refresh_token()
    user_session = UserSession(
        user_id=user.id,
        customer_id=user.customer_id,
        refresh_token_hash=hash_refresh_token(refresh_token),
        expires_at=now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
        absolute_expires_at=now + timedelta(days=settings.SESSION_MAX_DAYS),
        last_used_at=now,
        ip_address=client.ip,
        user_agent=client.user_agent,
    )
    session.add(user_session)
    await session.flush()
    logger.info("login", extra={"session_id": str(user_session.id)})
    return _issue(user, user_session, refresh_token, now)


async def refresh(session: AsyncSession, clock: Clock, refresh_token: str) -> IssuedTokens:
    """Rota el token de refresco: el anterior deja de servir y se entrega uno nuevo."""
    now = clock.now()
    token_hash = hash_refresh_token(refresh_token)
    user_session = await repository.get_session_by_refresh_hash(session, token_hash)
    if user_session is None:
        await _handle_unknown_refresh(session, token_hash, now)
        raise AuthenticationError(SESSION_EXPIRED)

    user = await repository.get_by_id(session, user_session.user_id)
    if (
        not user_session.is_usable(now)
        or user_session.absolute_expires_at <= now
        or user is None
        or not user.is_active
    ):
        raise AuthenticationError(SESSION_EXPIRED)
    if user.customer_id is not None:  # no rota el token de una organización cerrada
        await access.ensure_customer_access(session, user.customer_id)

    settings = get_settings()
    new_token = new_refresh_token()
    user_session.previous_refresh_token_hash = token_hash
    user_session.refresh_token_hash = hash_refresh_token(new_token)
    user_session.last_used_at = now
    user_session.expires_at = min(
        now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
        user_session.absolute_expires_at,
    )
    await session.flush()
    return _issue(user, user_session, new_token, now)


async def logout(session: AsyncSession, clock: Clock, session_id: UUID) -> None:
    """Revoca la sesión: su token de acceso y su token de refresco dejan de servir."""
    await session.execute(
        update(UserSession)
        .where(UserSession.id == session_id, UserSession.revoked_at.is_(None))
        .values(revoked_at=clock.now(), revoked_reason=SessionRevokedReason.LOGOUT)
    )


async def change_password(
    session: AsyncSession,
    clock: Clock,
    *,
    user_id: UUID,
    session_id: UUID,
    current_password: str,
    new_password: str,
) -> None:
    """Cambia la contraseña y levanta el cambio obligatorio pendiente.

    Las demás sesiones del usuario se cierran; la actual sigue abierta.
    """
    user = await repository.get_by_id(session, user_id)
    if user is None:
        raise NotFoundError("El usuario no existe.")
    if not await verify_password(current_password, user.password_hash):
        raise InvalidInputError(
            "La contraseña actual no es correcta.", code="invalid_current_password"
        )
    if await verify_password(new_password, user.password_hash):
        raise InvalidInputError(
            "La nueva contraseña debe ser distinta de la actual.", code="password_reused"
        )

    now = clock.now()
    user.password_hash = await hash_password(new_password)
    user.must_change_password = False
    user.password_changed_at = now
    await session.execute(
        update(UserSession)
        .where(
            UserSession.user_id == user_id,
            UserSession.id != session_id,
            UserSession.revoked_at.is_(None),
        )
        .values(revoked_at=now, revoked_reason=SessionRevokedReason.PASSWORD_CHANGED)
    )
    logger.info("password_changed")


def _issue(
    user: User, user_session: UserSession, refresh_token: str, now: datetime
) -> IssuedTokens:
    settings = get_settings()
    access_token = create_access_token(
        user.id, user.customer_id, user.role, user_session.id, now=now
    )
    return IssuedTokens(
        access_token=access_token,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        refresh_token=refresh_token,
        refresh_expires_at=user_session.expires_at,
        user=user,
    )


async def _ensure_customer_access(session: AsyncSession, customer_id: UUID) -> None:
    """Rechaza el login si su organización no existe. La contraseña era correcta: no se registra
    como intento fallido ni se crea la sesión."""
    try:
        await access.ensure_customer_access(session, customer_id)
    except AppError as exc:
        logger.info(
            "login_rejected_customer_access",
            extra={"customer_id": str(customer_id), "code": exc.code},
        )
        raise


async def _ensure_not_locked(
    session: AsyncSession, now: datetime, email: str, ip: str | None
) -> None:
    settings = get_settings()
    window = timedelta(minutes=settings.LOGIN_LOCKOUT_WINDOW_MINUTES)
    since = now - window
    by_email = await repository.count_failures_by_email(session, email, since)
    by_ip = await repository.count_failures_by_ip(session, ip, since) if ip else 0
    if (
        by_email >= settings.LOGIN_MAX_FAILURES_PER_EMAIL
        or by_ip >= settings.LOGIN_MAX_FAILURES_PER_IP
    ):
        logger.warning("login_locked", extra={"failures_email": by_email, "failures_ip": by_ip})
        raise TooManyRequestsError(
            TOO_MANY_ATTEMPTS, retry_after_seconds=int(window.total_seconds())
        )


async def _handle_unknown_refresh(session: AsyncSession, token_hash: str, now: datetime) -> None:
    """Un token ya rotado que vuelve a usarse indica robo: se revoca la sesión entera."""
    reused = await repository.get_session_by_previous_hash(session, token_hash)
    if reused is None or reused.revoked_at is not None:
        return
    if now - reused.last_used_at <= REFRESH_RACE_GRACE:
        return
    logger.warning("refresh_token_reuse", extra={"session_id": str(reused.id)})
    session_id = reused.id

    async def _revoke(own: AsyncSession) -> None:
        await own.execute(
            update(UserSession)
            .where(UserSession.id == session_id, UserSession.revoked_at.is_(None))
            .values(revoked_at=now, revoked_reason=SessionRevokedReason.TOKEN_REUSE)
        )

    await _in_own_transaction(_revoke)


async def _record_failure(email: str, ip: str | None, now: datetime) -> None:
    async def _insert(own: AsyncSession) -> None:
        own.add(LoginAttempt(email=email, ip_address=ip, succeeded=False, attempted_at=now))

    await _in_own_transaction(_insert)


async def _in_own_transaction(work: Callable[[AsyncSession], Awaitable[None]]) -> None:
    async with get_sessionmaker()() as own, own.begin():
        await work(own)
