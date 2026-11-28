"""Clave de idempotencia por usuario (`iam.idempotency_keys`)."""

from datetime import datetime
from typing import Any
from uuid import UUID

from sqlalchemy import CHAR, DateTime, ForeignKey, ForeignKeyConstraint, SmallInteger, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.models import Base, TimestampMixin, UUIDPrimaryKeyMixin


class IdempotencyKey(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Huella de la petición y respuesta confirmada. Con RLS por cliente; NULL para el staff."""

    __tablename__ = "idempotency_keys"
    __table_args__ = (
        ForeignKeyConstraint(
            ["customer_id", "user_id"],
            ["iam.users.customer_id", "iam.users.id"],
            name="idempotency_keys_user_customer_fk",
            ondelete="RESTRICT",
        ),
        {"schema": "iam"},
    )

    user_id: Mapped[UUID] = mapped_column(ForeignKey("iam.users.id", ondelete="RESTRICT"))
    customer_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("crm.customers.id", ondelete="RESTRICT")
    )
    idempotency_key: Mapped[str] = mapped_column(String(100))
    request_method: Mapped[str] = mapped_column(String(10))
    request_path: Mapped[str] = mapped_column(String(500))
    request_hash: Mapped[str] = mapped_column(CHAR(64))
    response_status: Mapped[int | None] = mapped_column(SmallInteger)
    # none_as_null: un cuerpo vacío (204) se guarda como NULL de SQL, no como JSON null.
    response_body: Mapped[Any | None] = mapped_column(JSONB(none_as_null=True))
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
