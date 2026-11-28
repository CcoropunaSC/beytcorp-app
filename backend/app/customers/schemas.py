"""Schemas de clientes (organizaciones). Los límites repiten los de la base para responder 422
antes de llegar a ella."""

from datetime import datetime
from typing import Annotated, Self
from uuid import UUID

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    StringConstraints,
    model_validator,
)

from app.customers.models import TaxIdType
from app.iam.schemas import FullName, TemporaryPassword
from app.shared.schemas import PatchModel
from app.shared.text import normalize_name
from app.shared.validators import DNI_RE, FOREIGN_ID_RE, is_valid_ruc, normalize_phone

CompanyName = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=200),
    AfterValidator(normalize_name),
]
Phone = Annotated[
    str, StringConstraints(strip_whitespace=True, max_length=30), AfterValidator(normalize_phone)
]
Address = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=300)]
Notes = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)]
Country = Annotated[str, StringConstraints(pattern=r"^[A-Z]{2}$")]
Reason = Annotated[str, StringConstraints(strip_whitespace=True, min_length=5, max_length=255)]


def check_tax_id(kind: TaxIdType, value: str) -> None:
    """BC-01: mismo formato que los CHECK de `crm.customers`."""
    if kind == TaxIdType.RUC and not is_valid_ruc(value):
        raise ValueError("RUC no válido")
    if kind == TaxIdType.DNI and not DNI_RE.match(value):
        raise ValueError("El DNI debe tener 8 dígitos")
    if kind == TaxIdType.FOREIGN_ID and not FOREIGN_ID_RE.match(value):
        raise ValueError("Documento no válido: de 4 a 20 letras, dígitos o guiones")


class ContactFields(BaseModel):
    email: EmailStr = Field(max_length=254, description="Correo de facturación y avisos")
    phone: Phone | None = None
    address: Address | None = None


class InitialAdmin(BaseModel):
    """Primer usuario del portal (admin de la organización)."""

    email: EmailStr = Field(max_length=254)
    full_name: FullName
    temporary_password: TemporaryPassword


class CustomerCreate(ContactFields):
    tax_id_type: TaxIdType
    tax_id: Annotated[str, StringConstraints(strip_whitespace=True, min_length=4, max_length=20)]
    legal_name: CompanyName
    trade_name: CompanyName | None = None
    country_code: Country = "PE"
    notes: Notes | None = None
    portal_admin: InitialAdmin | None = Field(
        default=None, description="Opcional: crea el primer usuario del portal"
    )

    @model_validator(mode="after")
    def _valid_tax_id(self) -> Self:
        check_tax_id(self.tax_id_type, self.tax_id)
        return self


class CustomerUpdate(PatchModel):
    """Datos editables. El documento se corrige aparte (`TaxIdCorrection`, BC-01)."""

    model_config = ConfigDict(extra="forbid")
    clearable = frozenset({"trade_name", "phone", "address", "notes"})

    legal_name: CompanyName | None = None
    trade_name: CompanyName | None = None
    email: EmailStr | None = Field(default=None, max_length=254)
    phone: Phone | None = None
    address: Address | None = None
    country_code: Country | None = None
    notes: Notes | None = None


class TaxIdCorrection(BaseModel):
    """Corrige un documento registrado por error (BC-01): solo mientras ningún SaaS haya recibido
    al cliente."""

    model_config = ConfigDict(extra="forbid")

    tax_id_type: TaxIdType
    tax_id: Annotated[str, StringConstraints(strip_whitespace=True, min_length=4, max_length=20)]
    reason: Reason

    @model_validator(mode="after")
    def _valid_tax_id(self) -> Self:
        check_tax_id(self.tax_id_type, self.tax_id)
        return self


class CustomerContactUpdate(PatchModel):
    """Lo que el admin de la organización edita desde el portal."""

    model_config = ConfigDict(extra="forbid")
    clearable = frozenset({"phone", "address"})

    email: EmailStr | None = Field(default=None, max_length=254)
    phone: Phone | None = None
    address: Address | None = None


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    tax_id_type: TaxIdType
    tax_id: str
    legal_name: str
    trade_name: str | None
    display_name: str
    email: str
    phone: str | None
    address: str | None
    country_code: str
    created_at: datetime
    updated_at: datetime


class CustomerDetail(CustomerResponse):
    notes: str | None
    tax_id_editable: bool = Field(
        default=True,
        description="El documento se puede corregir: ningún SaaS recibió aún al cliente (BC-01)",
    )


class CustomerListItem(CustomerResponse):
    tenancy_count: int = Field(description="Tenencias activas en SaaS")
