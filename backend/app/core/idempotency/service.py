"""Reglas de la idempotencia (architecture.md §6.2), sin dependencias de HTTP.

Ciclo de una petición con `Idempotency-Key`, todo dentro de la transacción de la operación:

1. `begin` reserva la clave del usuario. Si ya existe y está vigente:
   - misma huella (método, ruta y cuerpo) → se devuelve la respuesta guardada (`StoredResponse`);
   - otra huella → 422 `idempotency_key_reused`.
   Si otra petición con la misma clave sigue en curso, se espera a que termine (hasta
   `IDEMPOTENCY_WAIT_SECONDS`) y luego se repite su respuesta; si no termina a tiempo, 409
   `idempotency_in_progress`.
2. Se ejecuta la operación.
3. `complete` guarda status y cuerpo. El commit de la operación confirma también la clave; si
   la operación lanza un error (regla de negocio, 404, 409...), todo se revierte y la clave
   queda libre para reintentar.
"""

import hashlib
import hmac
import json
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any
from uuid import UUID

from sqlalchemy.exc import DBAPIError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import ConflictError, InvalidInputError
from app.core.idempotency import repository
from app.core.idempotency.models import IdempotencyKey

LOCK_NOT_AVAILABLE = "55P03"
KEY_REUSED = (
    "Esta clave de idempotencia ya se usó con otra operación. Genera una clave nueva por operación."
)
IN_PROGRESS = (
    "Hay una operación en curso con la misma clave de idempotencia. Espera un momento y "
    "reintenta con la misma clave."
)


@dataclass(frozen=True, slots=True)
class IdempotencyScope:
    """Dueño de las claves y transacción donde se guardan (la misma de la operación)."""

    session: AsyncSession
    user_id: UUID
    customer_id: UUID | None  # None para el staff


@dataclass(frozen=True, slots=True)
class RequestFingerprint:
    method: str
    path: str
    digest: str  # HMAC-SHA256 en hexadecimal


@dataclass(frozen=True, slots=True)
class Claim:
    """Clave reservada por esta transacción; falta guardar la respuesta."""

    key_id: UUID


@dataclass(frozen=True, slots=True)
class StoredResponse:
    status: int
    body: Any | None


def _canonical_body(body: bytes) -> bytes:
    """JSON con claves ordenadas y sin espacios: el mismo contenido da la misma huella."""
    if not body:
        return b""
    try:
        parsed = json.loads(body)
    except ValueError:
        return body
    return json.dumps(parsed, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()


def fingerprint(
    secret: bytes, *, method: str, path: str, query: str, body: bytes
) -> RequestFingerprint:
    """Huella de la petición. Es un HMAC con clave del servidor y no un SHA-256 simple porque
    algunos cuerpos llevan contraseñas temporales: con la base sola no se pueden adivinar."""
    mac = hmac.new(secret, digestmod=hashlib.sha256)
    for part in (method.upper().encode(), path.encode(), query.encode()):
        mac.update(part + b"\n")
    mac.update(_canonical_body(body))
    return RequestFingerprint(method=method.upper(), path=path, digest=mac.hexdigest())


def canonical_form(fields: list[tuple[str, str | None, bytes]]) -> bytes:
    """Cuerpo canónico de un formulario (`multipart/form-data` o urlencoded): campos ordenados
    por nombre, con el nombre y el contenido de cada archivo. El separador multipart cambia en
    cada envío, así que el reintento de la misma carga (p. ej. el certificado de HU-012) debe
    dar la misma huella sin depender de los bytes crudos. `fields` es (nombre, archivo o None,
    contenido)."""
    parts = [b"form-v1"]
    for name, filename, content in sorted(fields, key=lambda f: (f[0], f[1] or "", f[2])):
        header = f"{name}\x00{'' if filename is None else 'file:' + filename}\x00{len(content)}\x00"
        parts.append(header.encode() + content)
    return b"\n".join(parts)


def derive_secret(master_key: str) -> bytes:
    """Clave del HMAC derivada del secreto de la API (no se reutiliza la clave tal cual)."""
    return hmac.new(master_key.encode(), b"beytcorp-idempotency-v1", hashlib.sha256).digest()


async def begin(
    scope: IdempotencyScope,
    key: str,
    request: RequestFingerprint,
    *,
    now: datetime,
    ttl: timedelta,
    wait_seconds: int,
) -> Claim | StoredResponse:
    """Reserva la clave o devuelve la respuesta guardada de la misma petición."""
    key_id = await _claim_waiting(scope, key, request, now=now, ttl=ttl, wait_seconds=wait_seconds)
    if key_id is not None:
        return Claim(key_id)
    stored = await repository.get(scope.session, scope.user_id, key)
    if stored is None or stored.response_status is None:
        # No debería ocurrir: la fila se confirma siempre con su respuesta.
        raise ConflictError(IN_PROGRESS, code="idempotency_in_progress")
    if not _same_request(stored, request):
        raise InvalidInputError(KEY_REUSED, code="idempotency_key_reused")
    return StoredResponse(stored.response_status, stored.response_body)


async def _claim_waiting(
    scope: IdempotencyScope,
    key: str,
    request: RequestFingerprint,
    *,
    now: datetime,
    ttl: timedelta,
    wait_seconds: int,
) -> UUID | None:
    """`claim` con un tope de espera por la otra transacción; luego restaura lock_timeout."""
    session = scope.session
    previous = await repository.get_lock_timeout(session)
    await repository.set_lock_timeout(session, f"{wait_seconds}s")
    try:
        key_id = await repository.claim(
            session,
            user_id=scope.user_id,
            customer_id=scope.customer_id,
            key=key,
            method=request.method,
            path=request.path,
            request_hash=request.digest,
            now=now,
            expires_at=now + ttl,
        )
    except DBAPIError as exc:
        if getattr(exc.orig, "sqlstate", None) == LOCK_NOT_AVAILABLE:
            # La transacción quedó abortada; el error la revierte por completo.
            raise ConflictError(IN_PROGRESS, code="idempotency_in_progress") from exc
        raise
    await repository.set_lock_timeout(session, previous)
    return key_id


def _same_request(stored: IdempotencyKey, request: RequestFingerprint) -> bool:
    return (
        stored.request_method == request.method
        and stored.request_path == request.path
        and hmac.compare_digest(stored.request_hash, request.digest)
    )


async def complete(
    scope: IdempotencyScope, claim: Claim, *, status: int, body: Any | None, now: datetime
) -> None:
    """Guarda la respuesta en la transacción de la operación: se confirma junto con ella."""
    await repository.complete(scope.session, claim.key_id, status=status, body=body, now=now)
