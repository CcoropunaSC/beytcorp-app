"""Filtros de búsqueda por texto del usuario (siempre con parámetros enlazados)."""

from sqlalchemy import ColumnElement, SQLColumnExpression, func

from app.shared.validators import escape_like


def contains_folded(column: SQLColumnExpression[str], search: str) -> ColumnElement[bool]:
    """La columna contiene `search` sin distinguir mayúsculas ni tildes.

    Aplica `ref.fold_search` a ambos lados; los comodines del usuario se
    escapan, así `50%` busca el texto literal.
    """
    pattern = f"%{escape_like(search)}%"
    return func.ref.fold_search(column).like(func.ref.fold_search(pattern), escape="\\")


def folded(column: SQLColumnExpression[str]) -> ColumnElement[str]:
    """Clave de orden alfabético sin distinguir mayúsculas ni tildes. No depende de la
    intercalación de la base (en la imagen Alpine, `Á` quedaría después de `z`)."""
    return func.ref.fold_search(column)
