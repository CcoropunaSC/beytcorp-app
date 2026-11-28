"""Registro de acciones críticas en la bitácora (BC-20) y su consulta para el owner.

Se escribe en la misma transacción que la acción: si la acción se revierte, su registro también.
Nunca se guardan contraseñas, hashes, tokens, secretos ni API keys en `before` / `after`; al
leer, `redact` oculta cualquier clave sensible que se hubiera colado (defensa en profundidad).
"""

from dataclasses import dataclass
from ipaddress import ip_address
from typing import Any, Final
from uuid import UUID

from fastapi import Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.audit.models import AuditLog

REDACTED: Final = "[oculto]"
SENSITIVE_FRAGMENTS: Final = ("password", "hash", "secret", "token", "api_key")


@dataclass(frozen=True, slots=True)
class Actor:
    """Quién hizo la acción y desde dónde."""

    user_id: UUID | None  # None para procesos automáticos o un SaaS
    role: str
    ip: str | None = None  # validada como dirección IP
    user_agent: str | None = None

    @classmethod
    def from_request(cls, user_id: UUID, role: str, request: Request) -> "Actor":
        host = request.client.host if request.client else None
        try:
            ip = str(ip_address(host)) if host else None
        except ValueError:
            ip = None
        user_agent = request.headers.get("user-agent")
        return cls(user_id, role, ip, user_agent[:255] if user_agent else None)


SYSTEM = Actor(user_id=None, role="system")


async def record(
    session: AsyncSession,
    actor: Actor,
    *,
    action: str,
    entity_type: str,
    entity_id: UUID | None,
    customer_id: UUID | None,
    before: dict[str, Any] | None = None,
    after: dict[str, Any] | None = None,
    reason: str | None = None,
) -> None:
    """`action` tiene la forma `entidad.verbo` (p. ej. `tenancy.created`), como exige el CHECK."""
    session.add(
        AuditLog(
            customer_id=customer_id,
            actor_user_id=actor.user_id,
            actor_role=actor.role,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            before_data=before,
            after_data=after,
            reason=reason,
            ip_address=actor.ip,
            user_agent=actor.user_agent,
        )
    )


def is_sensitive(key: str) -> bool:
    lowered = key.lower()
    return any(fragment in lowered for fragment in SENSITIVE_FRAGMENTS)


def redact(value: Any) -> Any:
    """Copia de `value` con `[oculto]` en toda clave sensible, a cualquier nivel."""
    if isinstance(value, dict):
        return {
            k: REDACTED if isinstance(k, str) and is_sensitive(k) else redact(v)
            for k, v in value.items()
        }
    if isinstance(value, list):
        return [redact(v) for v in value]
    return value
