"""Traducción al español de los errores de validación de Pydantic v2 (respuestas 422).

`translate(error)` recibe un error tal como lo entrega `RequestValidationError.errors()` (o
`ValidationError.errors()`) y devuelve el texto para el usuario. Es una función pura: no
depende de la petición ni de la configuración.

Los mensajes son cortos y sin jerga técnica (ni patrones, ni formatos ISO, ni listas de
valores): se muestran junto al campo y no deben desbordar otros componentes. El texto sale del
`type` del error y de los valores de su `ctx` (`min_length`, `ge`, ...).

Para ampliar la cobertura, agrega una entrada a `_TEMPLATES` (texto fijo o con
`{campo_de_ctx}`) o a `_BUILDERS` (cuando el texto necesita lógica, como el plural). Un tipo
no registrado responde `GENERIC_MESSAGE`: nunca se filtra el inglés de Pydantic.

Los `ValueError` de los validadores propios ya están en español: se conserva su texto, sin el
prefijo "Value error, " que agrega Pydantic.
"""

from collections.abc import Callable, Mapping
from decimal import Decimal
from typing import Any

GENERIC_MESSAGE = "Valor no válido"
INVALID_EMAIL = "Correo no válido"

# Prefijos que Pydantic y email-validator anteponen al texto de un ValueError.
_VALUE_ERROR_PREFIX = "Value error, "
_ASSERTION_PREFIX = "Assertion failed, "
_EMAIL_PREFIX = "value is not a valid email address"

# Mensajes cortos y sin jerga técnica: se muestran junto al campo, en espacios reducidos.
_TEMPLATES: dict[str, str] = {
    # Presencia y forma
    "missing": "Campo obligatorio",
    "extra_forbidden": "Campo no permitido",
    "json_invalid": "Datos no válidos",
    "json_type": "Datos no válidos",
    "model_type": "Datos no válidos",
    "model_attributes_type": "Datos no válidos",
    "dict_type": "Datos no válidos",
    "list_type": "Debe ser una lista",
    "tuple_type": "Debe ser una lista",
    "set_type": "Hay elementos repetidos",
    "frozen_set_type": "Hay elementos repetidos",
    "none_required": "Debe estar vacío",
    "is_instance_of": GENERIC_MESSAGE,
    "union_tag_invalid": GENERIC_MESSAGE,
    "union_tag_not_found": GENERIC_MESSAGE,
    "frozen_field": "No se puede modificar",
    "frozen_instance": "No se puede modificar",
    # Texto
    "string_type": "Debe ser texto",
    "string_sub_type": "Debe ser texto",
    "string_unicode": "Texto no válido",
    "string_pattern_mismatch": "Formato no válido",
    "bytes_type": "Debe ser texto",
    # Números
    "int_type": "Debe ser un número entero",
    "int_parsing": "Debe ser un número entero",
    "int_parsing_size": "Número demasiado grande",
    "int_from_float": "Debe ser un número entero",
    "float_type": "Debe ser un número",
    "float_parsing": "Debe ser un número",
    "finite_number": "Número no válido",
    "decimal_type": "Debe ser un número",
    "decimal_parsing": "Debe ser un número",
    "greater_than": "Debe ser mayor que {gt}",
    "greater_than_equal": "Mínimo {ge}",
    "less_than": "Debe ser menor que {lt}",
    "less_than_equal": "Máximo {le}",
    "multiple_of": "Debe ser múltiplo de {multiple_of}",
    # Booleanos e identificadores
    "bool_type": "Debe ser sí o no",
    "bool_parsing": "Debe ser sí o no",
    "uuid_type": "Identificador no válido",
    "uuid_parsing": "Identificador no válido",
    "uuid_version": "Identificador no válido",
    "url_type": "Dirección web no válida",
    "url_parsing": "Dirección web no válida",
    "url_scheme": "Dirección web no válida",
    # Fechas y horas
    "date_type": "Fecha no válida",
    "date_parsing": "Fecha no válida",
    "date_from_datetime_parsing": "Fecha no válida",
    "date_from_datetime_inexact": "Fecha no válida",
    "date_past": "Debe ser una fecha pasada",
    "date_future": "Debe ser una fecha futura",
    "datetime_type": "Fecha y hora no válidas",
    "datetime_parsing": "Fecha y hora no válidas",
    "datetime_from_date_parsing": "Fecha y hora no válidas",
    "datetime_object_invalid": "Fecha y hora no válidas",
    "datetime_past": "Debe ser una fecha pasada",
    "datetime_future": "Debe ser una fecha futura",
    "timezone_naive": "Zona horaria no válida",
    "timezone_aware": "Zona horaria no válida",
    "timezone_offset": "Zona horaria no válida",
    "time_type": "Hora no válida",
    "time_parsing": "Hora no válida",
    "time_delta_type": "Duración no válida",
    "time_delta_parsing": "Duración no válida",
}


def _plural(count: Any, singular: str, plural: str) -> str:
    return f"{count} {singular if count == 1 else plural}"


def _string_too_short(ctx: Mapping[str, Any]) -> str:
    return f"Mínimo {_plural(ctx['min_length'], 'carácter', 'caracteres')}"


def _string_too_long(ctx: Mapping[str, Any]) -> str:
    return f"Máximo {_plural(ctx['max_length'], 'carácter', 'caracteres')}"


def _too_short(ctx: Mapping[str, Any]) -> str:
    return f"Mínimo {_plural(ctx['min_length'], 'elemento', 'elementos')}"


def _too_long(ctx: Mapping[str, Any]) -> str:
    return f"Máximo {_plural(ctx['max_length'], 'elemento', 'elementos')}"


def _decimal_max_digits(ctx: Mapping[str, Any]) -> str:
    return f"Máximo {_plural(ctx['max_digits'], 'dígito', 'dígitos')}"


def _decimal_max_places(ctx: Mapping[str, Any]) -> str:
    return f"Máximo {_plural(ctx['decimal_places'], 'decimal', 'decimales')}"


def _decimal_whole_digits(ctx: Mapping[str, Any]) -> str:
    return f"Máximo {_plural(ctx['whole_digits'], 'dígito entero', 'dígitos enteros')}"


def _choice(ctx: Mapping[str, Any]) -> str:
    """Enum o Literal: la interfaz ofrece las opciones; listarlas alargaría el mensaje."""
    return "Opción no válida"


_BUILDERS: dict[str, Callable[[Mapping[str, Any]], str]] = {
    "string_too_short": _string_too_short,
    "string_too_long": _string_too_long,
    "too_short": _too_short,
    "too_long": _too_long,
    "decimal_max_digits": _decimal_max_digits,
    "decimal_max_places": _decimal_max_places,
    "decimal_whole_digits": _decimal_whole_digits,
    "enum": _choice,
    "literal_error": _choice,
}


def _value_error(msg: str, ctx: Mapping[str, Any]) -> str:
    """`ValueError` de un validador propio (texto en español) o del validador de correo."""
    if msg.startswith(_EMAIL_PREFIX):
        return INVALID_EMAIL
    error = ctx.get("error")
    text = str(error) if isinstance(error, Exception) else msg
    for prefix in (_VALUE_ERROR_PREFIX, _ASSERTION_PREFIX):
        text = text.removeprefix(prefix)
    return text.strip() or GENERIC_MESSAGE


def _display(value: Any) -> Any:
    """Números del `ctx` sin notación científica ni ceros de más (Decimal('1E+1') → 10)."""
    if isinstance(value, Decimal):
        normalized = value.normalize()
        return format(normalized, "f")
    if isinstance(value, float) and value.is_integer():
        return int(value)
    return value


def translate(error: Mapping[str, Any]) -> str:
    """Mensaje en español para un error de validación de Pydantic v2."""
    error_type = str(error.get("type", ""))
    ctx: Mapping[str, Any] = error.get("ctx") or {}
    if error_type in {"value_error", "assertion_error"}:
        return _value_error(str(error.get("msg", "")), ctx)
    try:
        if error_type in _BUILDERS:
            return _BUILDERS[error_type](ctx)
        if error_type in _TEMPLATES:
            return _TEMPLATES[error_type].format(**{k: _display(v) for k, v in ctx.items()})
    except (KeyError, ValueError, IndexError):
        # Falta un valor del ctx o no tiene el formato esperado: mejor genérico que inglés.
        return GENERIC_MESSAGE
    return GENERIC_MESSAGE
