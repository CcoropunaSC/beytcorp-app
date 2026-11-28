"""Contexto por petición (request_id, customer_id, user_id) disponible para logs y errores."""

from contextvars import ContextVar

request_id_var: ContextVar[str | None] = ContextVar("request_id", default=None)
customer_id_var: ContextVar[str | None] = ContextVar("customer_id", default=None)
user_id_var: ContextVar[str | None] = ContextVar("user_id", default=None)
