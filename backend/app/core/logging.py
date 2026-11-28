"""Logs estructurados en JSON con customer_id, request_id y user_id.

Nunca se registran contraseñas, tokens, secretos de webhook ni API keys.
"""

import json
import logging
import sys
from datetime import UTC, datetime
from typing import Any

from app.core.config import Settings
from app.core.context import customer_id_var, request_id_var, user_id_var

# Atributos estándar de LogRecord: lo demás que llegue en `extra=` se agrega al JSON.
_RESERVED = set(logging.makeLogRecord({}).__dict__) | {"message", "asctime"}


class JsonFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, Any] = {
            "timestamp": datetime.fromtimestamp(record.created, UTC).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
            "request_id": request_id_var.get(),
            "customer_id": customer_id_var.get(),
            "user_id": user_id_var.get(),
        }
        payload.update({k: v for k, v in record.__dict__.items() if k not in _RESERVED})
        if record.exc_info:
            payload["exception"] = self.formatException(record.exc_info)
        return json.dumps(payload, default=str, ensure_ascii=False)


class TextFormatter(logging.Formatter):
    """Formato legible para la terminal de desarrollo, con los campos de `extra=` al final."""

    def __init__(self) -> None:
        super().__init__("%(asctime)s %(levelname)s %(name)s - %(message)s")

    def format(self, record: logging.LogRecord) -> str:
        extras = {k: v for k, v in record.__dict__.items() if k not in _RESERVED}
        if request_id := request_id_var.get():
            extras["request_id"] = request_id
        line = super().format(record)
        return f"{line} {' '.join(f'{k}={v}' for k, v in extras.items())}" if extras else line


def setup_logging(settings: Settings) -> None:
    handler = logging.StreamHandler(sys.stdout)
    if settings.LOG_JSON:
        handler.setFormatter(JsonFormatter())
    else:
        handler.setFormatter(TextFormatter())
    logging.basicConfig(level=settings.LOG_LEVEL, handlers=[handler], force=True)
    # El middleware de contexto ya registra cada petición con su duración.
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    for noisy in ("asyncio", "httpx", "httpcore"):
        logging.getLogger(noisy).setLevel(logging.WARNING)
    logging.getLogger("sqlalchemy.engine").setLevel(
        logging.INFO if settings.DB_ECHO else logging.WARNING
    )
