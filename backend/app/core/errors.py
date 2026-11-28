"""Errores de dominio y su traducción a Problem Details (RFC 9457).

Los services lanzan estas excepciones; nunca `HTTPException`. Cada respuesta de error tiene
`type`, `title`, `status`, `detail` y `code` (código de regla `BC-xx` o código técnico), con
mensajes en español para el usuario final. Trazas, SQL y nombres de tablas solo van al log.
"""

import logging
from collections.abc import Mapping
from typing import Any, cast

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.context import request_id_var
from app.core.validation_messages import translate

logger = logging.getLogger(__name__)

PROBLEM_JSON = "application/problem+json"


class AppError(Exception):
    status: int = 500
    code: str = "internal_error"
    title: str = "Error interno"

    def __init__(
        self, detail: str, *, code: str | None = None, extra: dict[str, Any] | None = None
    ) -> None:
        super().__init__(detail)
        self.detail = detail
        # Campos adicionales del Problem Details (p. ej. `attribute_id` del valor rechazado).
        self.extra = extra
        if code is not None:
            self.code = code


class BusinessRuleViolation(AppError):
    """Una regla de negocio impide la operación. `code` es obligatorio: el ID de la regla."""

    status = 422
    title = "Regla de negocio"

    def __init__(self, code: str, detail: str, *, extra: dict[str, Any] | None = None) -> None:
        super().__init__(detail, code=code, extra=extra)


class InvalidInputError(AppError):
    """Dato rechazado por una verificación del servicio que no es una regla BR numerada."""

    status = 422
    code = "invalid_input"
    title = "Datos inválidos"


class ConflictError(AppError):
    status = 409
    code = "conflict"
    title = "Conflicto"


class NotFoundError(AppError):
    """También para recursos de otro cliente: se responde 404, nunca 403."""

    status = 404
    code = "not_found"
    title = "No encontrado"


class AuthenticationError(AppError):
    status = 401
    code = "unauthenticated"
    title = "No autenticado"


class PermissionDeniedError(AppError):
    status = 403
    code = "forbidden"
    title = "Sin permiso"


class TooManyRequestsError(AppError):
    status = 429
    code = "too_many_requests"
    title = "Demasiados intentos"

    def __init__(self, detail: str, *, retry_after_seconds: int) -> None:
        super().__init__(detail)
        self.retry_after_seconds = retry_after_seconds


def problem(
    request: Request,
    *,
    status: int,
    title: str,
    detail: str,
    code: str,
    extra: dict[str, Any] | None = None,
    headers: Mapping[str, str] | None = None,
) -> JSONResponse:
    body: dict[str, Any] = {
        "type": "about:blank",
        "title": title,
        "status": status,
        "detail": detail,
        "code": code,
        "instance": request.url.path,
        "request_id": request_id_var.get(),
    }
    if extra:
        body.update(extra)
    return JSONResponse(body, status_code=status, media_type=PROBLEM_JSON, headers=headers)


async def _app_error(request: Request, exc: Exception) -> JSONResponse:
    exc = cast(AppError, exc)
    headers: dict[str, str] | None = None
    if exc.status == 401:
        headers = {"WWW-Authenticate": "Bearer"}
    elif isinstance(exc, TooManyRequestsError):
        headers = {"Retry-After": str(exc.retry_after_seconds)}
    return problem(
        request,
        status=exc.status,
        title=exc.title,
        detail=exc.detail,
        code=exc.code,
        extra=exc.extra,
        headers=headers,
    )


async def _validation_error(request: Request, exc: Exception) -> JSONResponse:
    exc = cast(RequestValidationError, exc)
    # Mismo formato de siempre; solo `msg` pasa al español (`type` es un código y se conserva).
    errors = [
        {"loc": list(err["loc"]), "msg": translate(err), "type": err["type"]}
        for err in exc.errors()
    ]
    return problem(
        request,
        status=422,
        title="Datos inválidos",
        detail="Revisa los campos marcados.",
        code="validation_error",
        extra={"errors": errors},
    )


async def _integrity_error(request: Request, exc: Exception) -> JSONResponse:
    # La base es la última línea de defensa: si rechaza un dato, la API responde 409.
    # Los services deberían validar antes y lanzar una regla con mensaje específico.
    exc = cast(IntegrityError, exc)
    constraint = getattr(getattr(exc.orig, "__cause__", None), "constraint_name", None)
    logger.warning("integrity_error", extra={"constraint": constraint, "error": str(exc.orig)})
    return problem(
        request,
        status=409,
        title="Conflicto",
        detail="La operación no cumple una restricción de los datos.",
        code="integrity_error",
        extra={"constraint": constraint} if constraint else None,
    )


async def _http_error(request: Request, exc: Exception) -> JSONResponse:
    # Errores del enrutador (ruta inexistente, método no permitido). Starlette los genera con
    # textos en inglés; se reemplazan por mensajes en español.
    exc = cast(StarletteHTTPException, exc)
    messages = {
        404: ("No encontrado", "El recurso solicitado no existe."),
        405: ("Método no permitido", "La operación no está disponible para este recurso."),
    }
    title, detail = messages.get(exc.status_code, ("Error", str(exc.detail)))
    return problem(
        request,
        status=exc.status_code,
        title=title,
        detail=detail,
        code=f"http_{exc.status_code}",
        headers=exc.headers,
    )


async def _unhandled_error(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("unhandled_error")
    return problem(
        request,
        status=500,
        title="Error interno",
        detail="Ocurrió un error inesperado. Intenta nuevamente.",
        code="internal_error",
    )


def register_exception_handlers(app: FastAPI) -> None:
    app.add_exception_handler(AppError, _app_error)
    app.add_exception_handler(RequestValidationError, _validation_error)
    app.add_exception_handler(IntegrityError, _integrity_error)
    app.add_exception_handler(StarletteHTTPException, _http_error)
    app.add_exception_handler(Exception, _unhandled_error)
