"""Schemas de la integración con los SaaS."""

from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field


class CredentialsStatus(BaseModel):
    product_id: UUID
    api_key_prefix: str | None = Field(description="Inicio de la API key, para reconocerla")
    api_key_rotated_at: datetime | None


class RevealedSecret(BaseModel):
    """Se muestra una sola vez; la central no puede volver a mostrarlo."""

    value: str
    status: CredentialsStatus


License = dict[str, Any]
