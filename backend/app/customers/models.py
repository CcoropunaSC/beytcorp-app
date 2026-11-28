"""Clientes: organizaciones que contratan SaaS (esquema `crm`, BC-01)."""

from enum import StrEnum

from sqlalchemy import CHAR, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.models import Base, TimestampMixin, UUIDPrimaryKeyMixin, pg_enum


class TaxIdType(StrEnum):
    RUC = "ruc"
    DNI = "dni"
    FOREIGN_ID = "foreign_id"


class Customer(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "customers"
    __table_args__ = {"schema": "crm"}

    tax_id_type: Mapped[TaxIdType] = mapped_column(pg_enum(TaxIdType, "tax_id_type", "crm"))
    tax_id: Mapped[str] = mapped_column(String(20))
    legal_name: Mapped[str] = mapped_column(String(200))
    trade_name: Mapped[str | None] = mapped_column(String(200))
    email: Mapped[str] = mapped_column(String(254))
    phone: Mapped[str | None] = mapped_column(String(30))
    address: Mapped[str | None] = mapped_column(String(300))
    country_code: Mapped[str] = mapped_column(CHAR(2), server_default="PE")
    notes: Mapped[str | None] = mapped_column(String(1000))

    @property
    def display_name(self) -> str:
        return self.trade_name or self.legal_name
