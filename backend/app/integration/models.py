"""API key de cada SaaS (esquema `integration`)."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import CHAR, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.catalog.models import Product
from app.core.models import Base, TimestampMixin


class ProductCredentials(TimestampMixin, Base):
    """API key del SaaS: solo su SHA-256 y un prefijo para reconocerla."""

    __tablename__ = "product_credentials"
    __table_args__ = {"schema": "integration"}

    product_id: Mapped[UUID] = mapped_column(
        ForeignKey(Product.id, ondelete="CASCADE"), primary_key=True
    )
    api_key_hash: Mapped[str | None] = mapped_column(CHAR(64))
    api_key_prefix: Mapped[str | None] = mapped_column(String(12))
    api_key_rotated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
