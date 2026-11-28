"""Subida de imágenes del catálogo: valida, normaliza, guarda y devuelve la URL pública.

La imagen queda disponible al subirla; aparece en la landing cuando el owner guarda el contenido
del SaaS con esa URL (`PUT /admin/products/{id}/content`).
"""

import asyncio
import logging
from uuid import UUID

from fastapi import UploadFile
from pydantic import BaseModel
from sqlalchemy import exists, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.audit import service as audit
from app.audit.service import Actor
from app.catalog.image_processing import ImageLimits, process_image
from app.catalog.image_storage import ImageStorage, StorageError, image_key, public_url
from app.catalog.models import Product
from app.core.config import get_settings
from app.core.errors import AppError, InvalidInputError, NotFoundError

logger = logging.getLogger(__name__)


class ImageUploadResponse(BaseModel):
    url: str
    width: int
    height: int


class StorageUnavailableError(AppError):
    status = 503
    code = "storage_unavailable"
    title = "Almacenamiento no disponible"


async def _read_limited(file: UploadFile, max_bytes: int) -> bytes:
    data = await file.read(max_bytes + 1)
    if len(data) > max_bytes:
        raise InvalidInputError(
            f"La imagen pesa más de {max_bytes // 1_048_576} MB.", code="image_too_large_bytes"
        )
    if not data:
        raise InvalidInputError("El archivo está vacío.", code="image_empty")
    return data


async def upload_image(
    session: AsyncSession,
    actor: Actor,
    storage: ImageStorage,
    product_id: UUID,
    file: UploadFile,
) -> ImageUploadResponse:
    if not await session.scalar(select(exists().where(Product.id == product_id))):
        raise NotFoundError("El SaaS no existe.")
    settings = get_settings()
    data = await _read_limited(file, settings.IMAGE_MAX_UPLOAD_BYTES)
    limits = ImageLimits(
        settings.IMAGE_MAX_PIXELS, settings.IMAGE_MAX_SIDE_PX, settings.IMAGE_JPEG_QUALITY
    )
    image = await asyncio.to_thread(process_image, data, limits)
    key = image_key(product_id, image.sha256, image.extension)
    try:
        await storage.put(key, image.data, image.content_type, image.sha256)
    except StorageError as exc:
        logger.exception("No se pudo guardar la imagen %s", key)
        raise StorageUnavailableError(
            "No se pudo guardar la imagen. Inténtalo en unos minutos."
        ) from exc
    url = public_url(settings.IMAGES_PUBLIC_URL, key)
    await audit.record(
        session,
        actor,
        action="product.image_uploaded",
        entity_type="product",
        entity_id=product_id,
        customer_id=None,
        after={"url": url, "bytes": len(image.data)},
    )
    return ImageUploadResponse(url=url, width=image.width, height=image.height)
