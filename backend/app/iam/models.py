"""Usuarios del staff y del portal, sesiones e intentos de ingreso (esquema `iam`).

`iam.users` no tiene RLS: el login busca por correo antes de conocer el cliente. Toda consulta
de usuarios de un cliente filtra `customer_id` explícitamente en el repositorio.
"""

from datetime import datetime
from enum import StrEnum
from uuid import UUID

from sqlalchemy import CHAR, BigInteger, DateTime, ForeignKey, Identity, String, func
from sqlalchemy.dialects.postgresql import INET
from sqlalchemy.orm import Mapped, mapped_column

from app.core.models import Base, TimestampMixin, UUIDPrimaryKeyMixin, pg_enum
from app.customers.models import Customer


class UserRole(StrEnum):
    """Enum `iam.user_role`. Staff sin cliente; portal con cliente (BC-02)."""

    OWNER = "owner"
    CUSTOMER_ADMIN = "customer_admin"

    @property
    def is_staff(self) -> bool:
        return self in STAFF_ROLES


STAFF_ROLES = frozenset({UserRole.OWNER})
PORTAL_ROLES = frozenset({UserRole.CUSTOMER_ADMIN})


class User(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "users"
    __table_args__ = {"schema": "iam"}

    customer_id: Mapped[UUID | None] = mapped_column(ForeignKey(Customer.id, ondelete="RESTRICT"))
    email: Mapped[str] = mapped_column(String(254))
    password_hash: Mapped[str] = mapped_column(String(255))
    full_name: Mapped[str] = mapped_column(String(150))
    role: Mapped[UserRole] = mapped_column(pg_enum(UserRole, "user_role", "iam"))
    is_active: Mapped[bool] = mapped_column(server_default="true")
    must_change_password: Mapped[bool] = mapped_column(server_default="true")
    password_changed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class SessionRevokedReason(StrEnum):
    LOGOUT = "logout"
    USER_DEACTIVATED = "user_deactivated"  # lo pone el trigger trg_users_revoke_sessions
    TOKEN_REUSE = "token_reuse"  # noqa: S105  # motivo de revocación, no una clave
    PASSWORD_CHANGED = "password_changed"  # noqa: S105


class UserSession(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Sesión iniciada. Sin RLS: se busca por el hash del token de refresco."""

    __tablename__ = "user_sessions"
    __table_args__ = {"schema": "iam"}

    user_id: Mapped[UUID] = mapped_column(ForeignKey(User.id, ondelete="RESTRICT"))
    customer_id: Mapped[UUID | None] = mapped_column(ForeignKey(Customer.id, ondelete="RESTRICT"))
    refresh_token_hash: Mapped[str] = mapped_column(CHAR(64))
    previous_refresh_token_hash: Mapped[str | None] = mapped_column(CHAR(64))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    absolute_expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    last_used_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    revoked_reason: Mapped[str | None] = mapped_column(String(30))
    ip_address: Mapped[str | None] = mapped_column(INET)
    user_agent: Mapped[str | None] = mapped_column(String(255))

    def is_usable(self, now: datetime) -> bool:
        return self.revoked_at is None and self.expires_at > now


class LoginAttempt(Base):
    """Intento de inicio de sesión, para el bloqueo temporal."""

    __tablename__ = "login_attempts"
    __table_args__ = {"schema": "iam"}

    id: Mapped[int] = mapped_column(BigInteger, Identity(always=True), primary_key=True)
    email: Mapped[str] = mapped_column(String(254))
    ip_address: Mapped[str | None] = mapped_column(INET)
    succeeded: Mapped[bool]
    attempted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
