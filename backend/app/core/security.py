"""Hash de contraseñas (Argon2id) y tokens de acceso firmados (JWT).

Argon2id es lento a propósito y síncrono: se ejecuta en un hilo para no bloquear el event loop.
El token de acceso dura poco (15 minutos) y lleva el id de su sesión (`sid`), que se valida en
cada petición. El token de refresco es opaco: en la base solo se guarda su hash SHA-256.
"""

import asyncio
import hashlib
import secrets
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Literal

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

from app.core.config import get_settings
from app.core.errors import AuthenticationError

_hasher = PasswordHasher()  # Argon2id con los parámetros recomendados por argon2-cffi

# Hash real de una clave aleatoria: se verifica contra él cuando el correo no existe, para que
# la respuesta tarde lo mismo y no revele qué correos están registrados.
DUMMY_PASSWORD_HASH = _hasher.hash(secrets.token_hex(16))

SESSION_EXPIRED = "Tu sesión no es válida o expiró. Inicia sesión nuevamente."

TokenType = Literal["access"]


async def hash_password(password: str) -> str:
    return await asyncio.to_thread(_hasher.hash, password)


async def verify_password(password: str, password_hash: str) -> bool:
    def _verify() -> bool:
        try:
            return _hasher.verify(password_hash, password)
        except (VerificationError, InvalidHashError):
            return False

    return await asyncio.to_thread(_verify)


def password_needs_rehash(password_hash: str) -> bool:
    """True si el hash usa parámetros antiguos; se rehace en el siguiente login correcto."""
    return _hasher.check_needs_rehash(password_hash)


@dataclass(frozen=True, slots=True)
class TokenClaims:
    user_id: uuid.UUID
    customer_id: uuid.UUID | None
    session_id: uuid.UUID
    role: str
    token_id: str


def create_access_token(
    user_id: uuid.UUID,
    customer_id: uuid.UUID | None,
    role: str,
    session_id: uuid.UUID,
    *,
    now: datetime | None = None,
) -> str:
    settings = get_settings()
    issued_at = now or datetime.now(UTC)
    claims = {
        "sub": str(user_id),
        "cid": str(customer_id) if customer_id else None,
        "sid": str(session_id),
        "role": role,
        "type": "access",
        "iss": settings.JWT_ISSUER,
        "aud": settings.JWT_AUDIENCE,
        "iat": issued_at,
        "exp": issued_at + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
        "jti": uuid.uuid4().hex,
    }
    return jwt.encode(
        claims, settings.JWT_SECRET_KEY.get_secret_value(), algorithm=settings.JWT_ALGORITHM
    )


def decode_access_token(token: str) -> TokenClaims:
    settings = get_settings()
    try:
        claims = jwt.decode(
            token,
            settings.JWT_SECRET_KEY.get_secret_value(),
            algorithms=[settings.JWT_ALGORITHM],
            audience=settings.JWT_AUDIENCE,
            issuer=settings.JWT_ISSUER,
            leeway=settings.JWT_LEEWAY_SECONDS,
            options={"require": ["sub", "sid", "type", "role", "exp", "iat", "jti"]},
        )
        if claims["type"] != "access":
            raise AuthenticationError(SESSION_EXPIRED)
        customer = claims.get("cid")
        return TokenClaims(
            user_id=uuid.UUID(claims["sub"]),
            customer_id=uuid.UUID(customer) if customer else None,
            session_id=uuid.UUID(claims["sid"]),
            role=str(claims["role"]),
            token_id=str(claims["jti"]),
        )
    except (jwt.PyJWTError, ValueError) as exc:
        raise AuthenticationError(SESSION_EXPIRED) from exc


def new_refresh_token() -> str:
    """Token de refresco aleatorio de 256 bits. Se entrega una sola vez al cliente."""
    return secrets.token_urlsafe(32)


def hash_refresh_token(token: str) -> str:
    """Hash SHA-256 en hexadecimal. Basta un hash rápido: el token ya tiene 256 bits al azar."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()
