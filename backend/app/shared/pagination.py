"""Paginación de listados por páginas (mismo contrato que ferrexie).

- `page_query(spec)`: dependencia que valida `page` (>= 1), `page_size` (10, 20, 50 o 100) y
  `sort` contra la lista blanca `SortSpec` del endpoint (422 `sort_invalid`).
- `paginate_offset`: aplica el orden (+ desempate por `id`), `OFFSET/LIMIT` y el `COUNT` con
  los mismos filtros, en la misma transacción.
- `OffsetPage[T]`: respuesta `{items, total, page, page_size}`.
"""

from collections.abc import Callable, Mapping
from dataclasses import dataclass
from enum import IntEnum
from typing import Annotated, Any

from fastapi import Query
from pydantic import BaseModel
from sqlalchemy import (
    ColumnElement,
    Row,
    Select,
    SQLColumnExpression,
    func,
    select,
)
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppError


class PageSize(IntEnum):
    """Tamaños de página admitidos. Otro valor es un 422 de validación ("Opción no válida")."""

    TEN = 10
    TWENTY = 20
    FIFTY = 50
    HUNDRED = 100


SORT_INVALID = "Orden no válido"


class InvalidSortError(AppError):
    """`sort` fuera de la lista blanca del endpoint. Además del `code`, trae `errors` con el
    mismo formato de un 422 de validación, para que el cliente lo muestre junto al campo."""

    status = 422
    code = "sort_invalid"
    title = "Datos inválidos"

    def __init__(self) -> None:
        super().__init__(
            SORT_INVALID,
            extra={"errors": [{"loc": ["query", "sort"], "msg": SORT_INVALID, "type": self.code}]},
        )


type SortKey = SQLColumnExpression[Any]
type SortKeys = SortKey | tuple[SortKey, ...]


@dataclass(frozen=True, slots=True)
class SortSpec:
    """Lista blanca de `sort` de un endpoint: campo público → expresión SQL (o varias, para un
    orden compuesto; todas siguen el sentido pedido). `tiebreak` (el `id` de la entidad
    principal) va siempre al final, en el mismo sentido, para que las páginas sean estables.
    `default` es el valor de `sort` cuando el cliente no lo envía (p. ej. `-created_at`)."""

    fields: Mapping[str, SortKeys]
    default: str
    tiebreak: SortKey

    def __post_init__(self) -> None:
        if self.parse(self.default) is None:  # pragma: no cover - error de programación
            raise ValueError(f"Orden por defecto fuera de la lista: {self.default}")

    def parse(self, sort: str) -> tuple[str, bool] | None:
        """`(campo, descendente)`, o None si el campo no está en la lista blanca."""
        descending = sort.startswith("-")
        field = sort[1:] if descending else sort
        return (field, descending) if field in self.fields else None

    def order_by(self, field: str, *, descending: bool) -> list[ColumnElement[Any]]:
        keys = self.fields[field]
        columns = keys if isinstance(keys, tuple) else (keys,)
        return [c.desc() if descending else c.asc() for c in (*columns, self.tiebreak)]

    def describe(self) -> str:
        names = ", ".join(f"`{name}`" for name in self.fields)
        return f"Campos: {names}. Con `-` delante es descendente. Por defecto `{self.default}`."


@dataclass(frozen=True, slots=True)
class PageQuery:
    """Página pedida, ya validada contra el `SortSpec` del endpoint (ver `page_query`)."""

    page: int
    page_size: int
    sort: str
    descending: bool

    @property
    def offset(self) -> int:
        return (self.page - 1) * self.page_size


def page_query(spec: SortSpec) -> Callable[..., PageQuery]:
    """Dependencia FastAPI de un listado por páginas con la lista blanca `spec`."""

    def dependency(
        page: Annotated[int, Query(ge=1, description="Número de página, desde 1")] = 1,
        page_size: Annotated[PageSize, Query(description="Filas por página")] = PageSize.TWENTY,
        sort: Annotated[str | None, Query(max_length=50, description=spec.describe())] = None,
    ) -> PageQuery:
        parsed = spec.parse(sort or spec.default)
        if parsed is None:
            raise InvalidSortError
        field, descending = parsed
        return PageQuery(page=page, page_size=int(page_size), sort=field, descending=descending)

    return dependency


class OffsetPage[T](BaseModel):
    """Una página de un listado: `total` cuenta todas las filas que cumplen los filtros."""

    items: list[T]
    total: int
    page: int
    page_size: int

    @classmethod
    def of(cls, items: list[T], total: int, params: PageQuery) -> "OffsetPage[T]":
        return cls(items=items, total=total, page=params.page, page_size=params.page_size)


async def paginate_offset[*Ts](
    session: AsyncSession, query: Select[*Ts], spec: SortSpec, params: PageQuery
) -> tuple[list[Row[*Ts]], int]:
    """Filas de la página pedida y el total de filas que cumplen los filtros de `query`.

    El `COUNT` usa la misma consulta (sin orden) en la misma sesión y va primero: una página
    posterior a la última no consulta filas y devuelve `[]` con el total real.
    """
    counted = select(func.count()).select_from(query.order_by(None).subquery())
    total = int((await session.execute(counted)).scalar_one())
    if params.offset >= total:
        return [], total
    ordered = query.order_by(None).order_by(
        *spec.order_by(params.sort, descending=params.descending)
    )
    rows = await session.execute(ordered.offset(params.offset).limit(params.page_size))
    return list(rows.all()), total
