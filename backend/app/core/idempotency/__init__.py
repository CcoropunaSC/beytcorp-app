"""Soporte de `Idempotency-Key` (architecture.md §6.2). Ver `endpoint.idempotent`."""

from app.core.idempotency.endpoint import (
    IDEMPOTENCY_HEADER,
    REPLAYED_HEADER,
    idempotent,
)
from app.core.idempotency.service import IdempotencyScope

__all__ = ["IDEMPOTENCY_HEADER", "REPLAYED_HEADER", "IdempotencyScope", "idempotent"]
