"""Schemas del catálogo de SaaS (staff y público)."""

from datetime import datetime
from decimal import Decimal
from typing import Annotated, Literal
from uuid import UUID

from pydantic import (
    AfterValidator,
    BaseModel,
    BeforeValidator,
    ConfigDict,
    Field,
    StringConstraints,
)

from app.catalog.models import ProductStatus
from app.commerce.models import BillingCycle
from app.core.config import get_settings
from app.customers.models import TaxIdType
from app.shared.schemas import PatchModel

Accent = Literal["primary", "cyan", "emerald", "amber", "violet"]
ProductCode = Annotated[
    str, StringConstraints(strip_whitespace=True, pattern=r"^[a-z][a-z0-9-]{1,39}$")
]
FeatureCode = Annotated[
    str, StringConstraints(strip_whitespace=True, pattern=r"^[a-z][a-z0-9_]{1,49}$")
]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
Tagline = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
LongText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]
Tag = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=30, pattern=r"^[^,]+$")
]
MAX_TAGS = 8


def _unique_tags(tags: list[str]) -> list[str]:
    """Sin repetidos (sin distinguir mayúsculas), en el orden en que se escribieron."""
    seen: set[str] = set()
    result = []
    for tag in tags:
        if tag.casefold() not in seen:
            seen.add(tag.casefold())
            result.append(tag)
    return result


def _split_tags(value: object) -> object:
    """En la base van separados por coma; en la API, como lista."""
    if value is None:
        return []
    if isinstance(value, str):
        return [t.strip() for t in value.split(",") if t.strip()]
    return value


def join_tags(tags: list[str] | None) -> str | None:
    return ", ".join(tags) if tags else None


TagsInput = Annotated[list[Tag], AfterValidator(_unique_tags), Field(max_length=MAX_TAGS)]
TagsOutput = Annotated[list[str], BeforeValidator(_split_tags)]
Url = Annotated[
    str, StringConstraints(strip_whitespace=True, pattern=r"^https?://", max_length=300)
]


def _image_origin(url: str) -> str:
    """https://, una ruta del sitio (`/…`) o una imagen subida a la central (IMAGES_PUBLIC_URL,
    que fuera de producción puede ser http://localhost)."""
    if url.startswith(("https://", "/")) or url.startswith(get_settings().IMAGES_PUBLIC_URL):
        return url
    raise ValueError("La imagen debe ser https:// o subida a la central")


ImageUrl = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=500),
    AfterValidator(_image_origin),
]
Icon = Annotated[str, StringConstraints(pattern=r"^[a-z0-9-]{2,40}$")]


class HighlightInput(BaseModel):
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
    description: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)
    ]
    icon: Icon = Field(description="Nombre del ícono (Heroicons en kebab-case)")


class ScreenshotInput(BaseModel):
    image_url: ImageUrl
    alt: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
    caption: Annotated[str, StringConstraints(strip_whitespace=True, max_length=100)] | None = None


class ProductCreate(BaseModel):
    code: ProductCode = Field(description="Estable: identifica al SaaS en URLs y eventos (BC-03)")
    name: Name
    tagline: Tagline | None = None
    description: LongText | None = None
    tags: TagsInput = Field(default_factory=list, description="De 0 a 8 tags (p. ej. rubros)")
    accent: Accent = "primary"
    app_url: Url | None = None
    required_tax_id_type: TaxIdType | None = None
    sort_order: int = Field(default=0, ge=0, le=999)
    show_plans: bool = Field(default=True, description="Mostrar planes y precios en la web")


class ProductUpdate(PatchModel):
    model_config = ConfigDict(extra="forbid")
    clearable = frozenset({"tagline", "description", "app_url", "required_tax_id_type"})

    name: Name | None = None
    tagline: Tagline | None = None
    description: LongText | None = None
    tags: TagsInput | None = Field(default=None, description="Reemplaza los tags; [] los quita")
    accent: Accent | None = None
    app_url: Url | None = None
    required_tax_id_type: TaxIdType | None = None
    status: ProductStatus | None = None
    sort_order: int | None = Field(default=None, ge=0, le=999)
    show_plans: bool | None = None


class ContentUpdate(BaseModel):
    """Reemplaza por completo los módulos destacados y las capturas (en ese orden)."""

    highlights: list[HighlightInput] = Field(max_length=12)
    screenshots: list[ScreenshotInput] = Field(max_length=8)


class HighlightResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    title: str
    description: str
    icon: str


class ScreenshotResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    image_url: str
    alt: str
    caption: str | None


class ProductResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    code: str
    name: str
    tagline: str | None
    description: str | None
    tags: TagsOutput
    accent: str
    app_url: str | None
    required_tax_id_type: TaxIdType | None
    status: ProductStatus
    sort_order: int
    show_plans: bool
    created_at: datetime
    updated_at: datetime


class ProductDetail(ProductResponse):
    highlights: list[HighlightResponse]
    screenshots: list[ScreenshotResponse]


# --- Catálogo público ----------------------------------------------------------------------


class PublicPrice(BaseModel):
    billing_cycle: BillingCycle
    price: Decimal
    monthly_equivalent: Decimal


class PublicPlan(BaseModel):
    code: str
    name: str
    description: str | None
    currency: str
    trial_days: int
    is_featured: bool
    prices: list[PublicPrice]


class PublicProduct(BaseModel):
    code: str
    name: str
    tagline: str | None
    description: str | None
    tags: TagsOutput
    accent: str
    highlights: list[HighlightResponse]
    screenshots: list[ScreenshotResponse]
    show_plans: bool = Field(description="False: la web no muestra planes ni precios")
    plans: list[PublicPlan] = Field(
        description="Planes públicos y activos, por orden; vacío si `show_plans` es False"
    )
