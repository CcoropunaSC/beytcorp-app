"""Catálogo de SaaS para el staff (`/admin/products`). Solo el owner."""

from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, File, Response, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.audit.service import Actor
from app.catalog import image_service, service
from app.catalog.image_service import ImageUploadResponse
from app.catalog.image_storage import ImageStorage, get_image_storage
from app.catalog.models import ProductStatus
from app.catalog.schemas import (
    ContentUpdate,
    ProductCreate,
    ProductDetail,
    ProductResponse,
    ProductUpdate,
)
from app.core.database import get_staff_session
from app.iam.dependencies import staff_actor, staff_idempotent
from app.iam.permissions import Access, Module

router = APIRouter(prefix="/admin/products", tags=["admin-catalog"])

Viewer = Annotated[Actor, Depends(staff_actor(Module.CATALOG, Access.VIEW))]
Editor = Annotated[Actor, Depends(staff_actor(Module.CATALOG, Access.EDIT))]
StaffSession = Annotated[AsyncSession, Depends(get_staff_session, scope="function")]
_ERRORS: dict[int | str, dict[str, Any]] = {
    401: {"description": "Sin sesión"},
    403: {"description": "Sin permiso"},
}


@router.get("", responses=_ERRORS)
async def list_products(
    _: Viewer, session: StaffSession, product_status: ProductStatus | None = None
) -> list[ProductResponse]:
    return await service.list_products(session, product_status)


@router.post("", status_code=status.HTTP_201_CREATED, responses=_ERRORS)
@staff_idempotent()
async def create_product(
    actor: Editor, session: StaffSession, body: ProductCreate
) -> ProductDetail:
    """Nace como borrador; se publica con `status: published`."""
    return await service.create_product(session, actor, body)


@router.get("/{product_id}", responses=_ERRORS)
async def get_product(_: Viewer, session: StaffSession, product_id: UUID) -> ProductDetail:
    return await service.get_product(session, product_id)


@router.patch("/{product_id}", responses=_ERRORS)
async def update_product(
    actor: Editor, session: StaffSession, product_id: UUID, body: ProductUpdate
) -> ProductDetail:
    """Edita datos y estado (borrador, publicado o retirado). El código no cambia (BC-03)."""
    return await service.update_product(session, actor, product_id, body)


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT, responses=_ERRORS)
async def delete_product(actor: Editor, session: StaffSession, product_id: UUID) -> Response:
    await service.delete_product(session, actor, product_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.put("/{product_id}/content", responses=_ERRORS)
async def replace_content(
    actor: Editor, session: StaffSession, product_id: UUID, body: ContentUpdate
) -> ProductDetail:
    """Reemplaza los módulos destacados y las capturas que muestra la landing."""
    return await service.replace_content(session, actor, product_id, body)


@router.post(
    "/{product_id}/images",
    status_code=status.HTTP_201_CREATED,
    responses={**_ERRORS, 422: {"description": "Formato, tamaño o archivo no válido"}},
)
async def upload_image(
    actor: Editor,
    session: StaffSession,
    storage: Annotated[ImageStorage, Depends(get_image_storage)],
    product_id: UUID,
    file: Annotated[UploadFile, File(description="JPG, PNG o WEBP")],
) -> ImageUploadResponse:
    """Sube una captura: se valida, se normaliza (sin metadatos) y se devuelve su URL pública.
    Se muestra en la landing al guardarla en el contenido del SaaS."""
    return await image_service.upload_image(session, actor, storage, product_id, file)
