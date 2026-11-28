"""Schemas de autenticación y de usuarios (staff y portal)."""

import re
from datetime import datetime
from enum import StrEnum
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints, field_validator

from app.iam.models import UserRole
from app.shared.schemas import PatchModel


class LoginRequest(BaseModel):
    email: EmailStr = Field(max_length=254)
    # Sin mínimo aquí: el mínimo de 8 se valida al crear o cambiar la contraseña. El máximo evita
    # que un texto enorme haga costoso el hash.
    password: str = Field(min_length=1, max_length=128)


class RefreshRequest(BaseModel):
    refresh_token: str = Field(min_length=20, max_length=200)


class AuthUser(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str
    full_name: str
    role: UserRole
    customer_id: UUID | None = Field(description="null para el staff")
    must_change_password: bool = Field(
        description="Si es true, la web debe pedir el cambio de contraseña antes de continuar"
    )


class TokenResponse(BaseModel):
    """El BFF de Next.js guarda ambos tokens en cookies httpOnly; nunca llegan al navegador."""

    access_token: str
    token_type: Literal["bearer"] = "bearer"  # noqa: S105  # tipo OAuth2, no una clave
    expires_in: int = Field(description="Segundos de validez del token de acceso")
    refresh_token: str
    refresh_expires_at: datetime
    user: AuthUser


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def _letters_and_digits(cls, value: str) -> str:
        """Igual que el formulario de la web: al menos una letra y un número."""
        if not re.search(r"[A-Za-z]", value) or not re.search(r"\d", value):
            raise ValueError("La contraseña debe incluir al menos una letra y un número")
        return value


# --- Usuarios (staff y portal) -------------------------------------------------------------

FullName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=150)]
# Al menos 8 caracteres; el usuario debe cambiarla al ingresar.
TemporaryPassword = Annotated[str, Field(min_length=8, max_length=128)]


class StaffRole(StrEnum):
    OWNER = UserRole.OWNER.value


class StaffUserCreate(BaseModel):
    email: EmailStr = Field(max_length=254)
    full_name: FullName
    role: StaffRole = StaffRole.OWNER
    temporary_password: TemporaryPassword


class StaffUserUpdate(PatchModel):
    full_name: FullName | None = None
    role: StaffRole | None = None
    is_active: bool | None = Field(default=None, description="false cierra sus sesiones")


class PortalUserCreate(BaseModel):
    """Usuario del portal: siempre administrador de su organización (rol único)."""

    model_config = ConfigDict(extra="forbid")

    email: EmailStr = Field(max_length=254)
    full_name: FullName
    temporary_password: TemporaryPassword


class PasswordReset(BaseModel):
    temporary_password: TemporaryPassword


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str
    full_name: str
    role: UserRole
    is_active: bool
    must_change_password: bool
    last_login_at: datetime | None
    created_at: datetime
    updated_at: datetime
