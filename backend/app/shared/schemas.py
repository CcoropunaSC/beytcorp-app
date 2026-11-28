"""Bases comunes para schemas de la API."""

from typing import Any, ClassVar, Self

from pydantic import BaseModel, model_validator


class PatchModel(BaseModel):
    """Cuerpo de un PATCH: omitir un campo lo deja igual; enviarlo como null no está permitido,
    salvo en los campos opcionales listados en `clearable` (null los borra)."""

    clearable: ClassVar[frozenset[str]] = frozenset()

    @model_validator(mode="after")
    def _reject_explicit_nulls(self) -> Self:
        nulls = sorted(
            name for name in self.model_fields_set - self.clearable if getattr(self, name) is None
        )
        if nulls:
            raise ValueError(f"No admite null: {', '.join(nulls)}")
        return self

    def changes(self) -> dict[str, Any]:
        return self.model_dump(exclude_unset=True)
