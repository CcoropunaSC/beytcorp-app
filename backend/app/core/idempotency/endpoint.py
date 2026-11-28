"""Decorador `idempotent` para endpoints FastAPI que crean o cambian estado.

Uso (el decorador va debajo de `@router.post`):

    @router.post("/sales", status_code=201)
    @portal_idempotent(required=True)     # app.iam.dependencies (portal y staff)
    async def create_sale(...) -> SaleResponse: ...

El decorador agrega al endpoint un parámetro oculto que depende de:
- `scope_dependency`: devuelve el usuario dueño de la clave y la sesión de la operación (la
  misma instancia que recibe el endpoint, gracias a la caché de dependencias de FastAPI);
- el encabezado `Idempotency-Key`, que queda declarado en el OpenAPI del endpoint (opcional u
  obligatorio según `required`).

Sin encabezado, el endpoint funciona igual que sin decorador. Con encabezado, la respuesta se
serializa aquí para poder guardarla antes del commit, y un reintento se responde sin ejecutar
el endpoint, con `Idempotent-Replayed: true`.
"""

import functools
import inspect
import json
import logging
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from datetime import timedelta
from typing import Annotated, Any, ParamSpec, TypeVar, cast

from fastapi import Depends, Header, Request, Response
from fastapi.encoders import jsonable_encoder
from fastapi.params import Header as HeaderInfo
from fastapi.responses import JSONResponse
from fastapi.routing import APIRoute
from pydantic import TypeAdapter
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.idempotency import service
from app.core.idempotency.service import Claim, IdempotencyScope, StoredResponse
from app.shared.clock import Clock, get_clock

logger = logging.getLogger(__name__)

IDEMPOTENCY_HEADER = "Idempotency-Key"
REPLAYED_HEADER = "Idempotent-Replayed"
KEY_MIN_LENGTH, KEY_MAX_LENGTH = 8, 100
KEY_PATTERN = r"^[A-Za-z0-9._:-]+$"
_PARAM = "idempotency_context__"

_DESCRIPTION = (
    "Clave opaca que identifica esta operación (8 a 100 caracteres: letras, dígitos y `._:-`; "
    "se recomienda un UUID nuevo por operación). Un reintento del mismo usuario con la misma "
    "clave y la misma petición devuelve la respuesta original sin repetir la operación, con el "
    f"encabezado `{REPLAYED_HEADER}: true`. La misma clave con otra petición responde 422 "
    "`idempotency_key_reused`; si la petición original sigue en curso, 409 "
    "`idempotency_in_progress`. Si la operación falla, la clave no queda usada. Vence a las 24 h."
)

ScopeDependency = Callable[..., Awaitable[IdempotencyScope]]
P = ParamSpec("P")
R = TypeVar("R")


@dataclass(frozen=True, slots=True)
class _Context:
    scope: IdempotencyScope
    clock: Clock
    route: object  # la ruta en curso (APIRoute), para serializar la respuesta
    claim: Claim | None = None  # None: petición sin encabezado
    replay: StoredResponse | None = None


def _header() -> HeaderInfo:
    header: HeaderInfo = Header(
        alias=IDEMPOTENCY_HEADER,
        min_length=KEY_MIN_LENGTH,
        max_length=KEY_MAX_LENGTH,
        pattern=KEY_PATTERN,
        description=_DESCRIPTION,
    )
    return header


_FORM_TYPES = frozenset({"multipart/form-data", "application/x-www-form-urlencoded"})


async def _request_body(request: Request) -> bytes:
    """Bytes para la huella. Un formulario ya lo leyó FastAPI (el flujo no se puede releer):
    se usa su versión canónica, a partir del formulario que Starlette deja en caché."""
    mime = request.headers.get("content-type", "").split(";")[0].strip().lower()
    if mime not in _FORM_TYPES:
        return await request.body()
    fields: list[tuple[str, str | None, bytes]] = []
    for name, value in (await request.form()).multi_items():
        if isinstance(value, str):
            fields.append((name, None, value.encode()))
            continue
        content = await value.read()
        await value.seek(0)  # el endpoint vuelve a leer el archivo
        fields.append((name, value.filename or "", content))
    return service.canonical_form(fields)


async def _start(
    request: Request, scope: IdempotencyScope, clock: Clock, settings: Settings, key: str | None
) -> _Context:
    """Reserva la clave o carga la respuesta guardada. Sin clave, no hace nada."""
    route = request.scope.get("route")
    if key is None:
        return _Context(scope, clock, route)
    request_fingerprint = service.fingerprint(
        service.derive_secret(settings.JWT_SECRET_KEY.get_secret_value()),
        method=request.method,
        path=request.url.path,
        query=request.url.query,
        body=await _request_body(request),
    )
    outcome = await service.begin(
        scope,
        key,
        request_fingerprint,
        now=clock.now(),
        ttl=timedelta(hours=settings.IDEMPOTENCY_KEY_TTL_HOURS),
        wait_seconds=settings.IDEMPOTENCY_WAIT_SECONDS,
    )
    if isinstance(outcome, StoredResponse):
        logger.info("idempotent_replay", extra={"path": request.url.path})
        return _Context(scope, clock, route, replay=outcome)
    return _Context(scope, clock, route, claim=outcome)


def _dependency(scope_dependency: ScopeDependency, required: bool) -> Callable[..., Any]:
    """Dependencia con el encabezado declarado como obligatorio u opcional en el OpenAPI."""
    Scope = Annotated[IdempotencyScope, Depends(scope_dependency)]
    Clk = Annotated[Clock, Depends(get_clock)]
    Config = Annotated[Settings, Depends(get_settings)]

    if required:

        async def required_key(
            request: Request,
            scope: Scope,
            clock: Clk,
            settings: Config,
            key: Annotated[str, _header()],
        ) -> _Context:
            return await _start(request, scope, clock, settings, key)

        return required_key

    async def optional_key(
        request: Request,
        scope: Scope,
        clock: Clk,
        settings: Config,
        key: Annotated[str | None, _header()] = None,
    ) -> _Context:
        return await _start(request, scope, clock, settings, key)

    return optional_key


@functools.cache
def _adapter(model: Any) -> TypeAdapter[Any]:
    return TypeAdapter(model)


def _to_response(route: object, result: object) -> Response:
    """Serializa como lo haría FastAPI con el `response_model` y el status de la ruta."""
    if isinstance(result, Response):
        return result
    if not isinstance(route, APIRoute):
        raise RuntimeError("idempotent: la petición no tiene una ruta de FastAPI")
    status = route.status_code or 200
    if route.response_model is None:
        return JSONResponse(jsonable_encoder(result), status_code=status)
    adapter = _adapter(route.response_model)
    content = adapter.dump_json(
        adapter.validate_python(result, from_attributes=True), by_alias=True
    )
    return Response(content=content, status_code=status, media_type="application/json")


def _stored_body(response: Response) -> Any | None:
    if not response.body:
        return None
    if not (response.media_type or "").endswith("json"):
        raise TypeError("idempotent: solo se guardan respuestas JSON o sin cuerpo")
    return json.loads(bytes(response.body))


def _replay(stored: StoredResponse) -> Response:
    headers = {REPLAYED_HEADER: "true"}
    if stored.body is None:
        return Response(status_code=stored.status, headers=headers)
    return JSONResponse(stored.body, status_code=stored.status, headers=headers)


def _ensure_same_session(context: _Context, kwargs: dict[str, Any]) -> None:
    """La clave debe guardarse en la transacción de la operación, no en otra."""
    for value in kwargs.values():
        if isinstance(value, AsyncSession) and value is not context.scope.session:
            raise RuntimeError("idempotent: el endpoint usa otra sesión que la del scope")


def idempotent(
    scope_dependency: ScopeDependency, *, required: bool = False
) -> Callable[[Callable[P, Awaitable[R]]], Callable[P, Awaitable[R]]]:
    """Hace idempotente un endpoint. `required=True` exige el encabezado."""
    dependency = _dependency(scope_dependency, required)

    def decorator(endpoint: Callable[P, Awaitable[R]]) -> Callable[P, Awaitable[R]]:
        signature = inspect.signature(endpoint)
        extra = inspect.Parameter(
            _PARAM,
            inspect.Parameter.KEYWORD_ONLY,
            annotation=Annotated[_Context, Depends(dependency)],
        )

        @functools.wraps(endpoint)
        async def wrapper(*args: Any, **kwargs: Any) -> Any:
            context: _Context = kwargs.pop(_PARAM)
            if context.replay is not None:
                return _replay(context.replay)
            _ensure_same_session(context, kwargs)
            result = await endpoint(*args, **kwargs)
            if context.claim is None:
                return result
            response = _to_response(context.route, result)
            await service.complete(
                context.scope,
                context.claim,
                status=response.status_code,
                body=_stored_body(response),
                now=context.clock.now(),
            )
            return response

        wrapper.__signature__ = signature.replace(  # type: ignore[attr-defined]
            parameters=[*signature.parameters.values(), extra]
        )
        return cast(Callable[P, Awaitable[R]], wrapper)

    return decorator
