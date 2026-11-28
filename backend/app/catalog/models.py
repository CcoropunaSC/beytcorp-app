"""Catálogo de SaaS: productos y contenido público (esquema `catalog`, BC-03)."""

from enum import StrEnum
from uuid import UUID

from sqlalchemy import ForeignKey, SmallInteger, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.models import Base, TimestampMixin, UUIDPrimaryKeyMixin, pg_enum
from app.customers.models import TaxIdType


class ProductStatus(StrEnum):
    DRAFT = "draft"
    PUBLISHED = "published"  # visible en el catálogo público
    RETIRED = "retired"  # ya no se ofrece; las tenencias existentes siguen


ACCENTS = ("primary", "cyan", "emerald", "amber", "violet")


class Product(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "products"
    __table_args__ = {"schema": "catalog"}

    code: Mapped[str] = mapped_column(String(40))
    name: Mapped[str] = mapped_column(String(100))
    tagline: Mapped[str | None] = mapped_column(String(200))
    description: Mapped[str | None] = mapped_column(String(2000))
    # Tags del SaaS separados por coma ("Ferreterías, Retail"); la API los expone como lista.
    tags: Mapped[str | None] = mapped_column(String(300))
    accent: Mapped[str] = mapped_column(String(20), server_default="primary")
    app_url: Mapped[str | None] = mapped_column(String(300))
    # Documento que exige el SaaS a sus clientes (p. ej. RUC para facturar ante SUNAT).
    required_tax_id_type: Mapped[TaxIdType | None] = mapped_column(
        pg_enum(TaxIdType, "tax_id_type", "crm")
    )
    status: Mapped[ProductStatus] = mapped_column(
        pg_enum(ProductStatus, "product_status", "catalog"), server_default=ProductStatus.DRAFT
    )
    sort_order: Mapped[int] = mapped_column(SmallInteger, server_default="0")
    # Si la landing muestra sus planes y precios (si no, invita a cotizar).
    show_plans: Mapped[bool] = mapped_column(server_default="true")

    highlights: Mapped[list["ProductHighlight"]] = relationship(
        order_by="ProductHighlight.sort_order",
        cascade="all, delete-orphan",
        passive_deletes=True,
        lazy="raise",
    )
    screenshots: Mapped[list["ProductScreenshot"]] = relationship(
        order_by="ProductScreenshot.sort_order",
        cascade="all, delete-orphan",
        passive_deletes=True,
        lazy="raise",
    )


class ProductHighlight(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "product_highlights"
    __table_args__ = {"schema": "catalog"}

    product_id: Mapped[UUID] = mapped_column(ForeignKey(Product.id, ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(String(80))
    description: Mapped[str] = mapped_column(String(200))
    icon: Mapped[str] = mapped_column(String(40))
    sort_order: Mapped[int] = mapped_column(SmallInteger, server_default="0")


class ProductScreenshot(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "product_screenshots"
    __table_args__ = {"schema": "catalog"}

    product_id: Mapped[UUID] = mapped_column(ForeignKey(Product.id, ondelete="CASCADE"))
    image_url: Mapped[str] = mapped_column(String(500))
    alt: Mapped[str] = mapped_column(String(200))
    caption: Mapped[str | None] = mapped_column(String(100))
    sort_order: Mapped[int] = mapped_column(SmallInteger, server_default="0")
