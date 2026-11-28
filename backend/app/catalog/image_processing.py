"""Validación y normalización de las imágenes del catálogo con Pillow (portado de ferrexie).

Función pura y síncrona (`process_image`): el servicio la corre en `asyncio.to_thread`.
1. El formato se verifica por el contenido: `JPEG`, `PNG` o `WEBP` (no la extensión ni el
   `Content-Type` del cliente); más píxeles que el máximo o una bomba de descompresión se rechazan
   antes de decodificar.
2. Se corrige la orientación (EXIF) y se pasa a sRGB.
3. Con transparencia real sale PNG; si no, JPEG RGB progresivo.
4. Se reduce al lado mayor permitido, sin agrandar nunca (`LANCZOS`).
5. No se copia ningún metadato (EXIF, GPS, XMP, comentarios).
"""

import hashlib
import io
from dataclasses import dataclass

from PIL import Image, ImageCms, ImageOps, UnidentifiedImageError

from app.core.errors import InvalidInputError

_ALLOWED = frozenset({"JPEG", "PNG", "WEBP"})


@dataclass(frozen=True, slots=True)
class ImageLimits:
    max_pixels: int
    max_side_px: int
    jpeg_quality: int


@dataclass(frozen=True, slots=True)
class ProcessedImage:
    content_type: str
    extension: str
    data: bytes
    width: int
    height: int
    sha256: str


def _format_invalid() -> InvalidInputError:
    return InvalidInputError("La imagen debe ser JPG, PNG o WEBP.", code="image_format_invalid")


def _too_large() -> InvalidInputError:
    return InvalidInputError(
        "La imagen tiene demasiados píxeles. Redúcela e inténtalo de nuevo.",
        code="image_too_large_pixels",
    )


def _open_checked(data: bytes, limits: ImageLimits) -> Image.Image:
    try:
        probe = Image.open(io.BytesIO(data))
        if probe.format not in _ALLOWED:
            raise _format_invalid()
        if probe.width * probe.height > limits.max_pixels:
            raise _too_large()
        probe.verify()  # tras verify() la imagen no se puede usar: se reabre
        image = Image.open(io.BytesIO(data))
        image.load()  # un archivo truncado falla aquí
    except Image.DecompressionBombError as exc:
        raise _too_large() from exc
    except UnidentifiedImageError as exc:
        raise _format_invalid() from exc
    except (OSError, SyntaxError, ValueError, EOFError) as exc:
        raise InvalidInputError(
            "La imagen está dañada o incompleta.", code="image_corrupt"
        ) from exc
    return image


def _to_srgb(image: Image.Image) -> Image.Image:
    """Convierte un perfil ICC distinto de sRGB (p. ej. Display P3) a sRGB; sin perfil, igual."""
    raw = image.info.get("icc_profile")
    if not raw or image.mode not in ("RGB", "RGBA"):
        return image
    try:
        source = ImageCms.ImageCmsProfile(io.BytesIO(raw))
        if "srgb" in ImageCms.getProfileDescription(source).lower():
            return image
        target = ImageCms.createProfile("sRGB")
        converted = ImageCms.profileToProfile(image, source, target, outputMode=image.mode)
    except (ImageCms.PyCMSError, OSError, ValueError, TypeError):
        return image  # perfil ilegible: se conservan los píxeles como están
    return converted if converted is not None else image


def _has_transparency(image: Image.Image) -> bool:
    if image.mode == "P" and "transparency" not in image.info:
        return False
    if image.mode not in ("RGBA", "LA", "PA", "P"):
        return False
    lowest = image.convert("RGBA").getchannel("A").getextrema()[0]
    return bool(int(lowest) < 255)  # type: ignore[arg-type]


def process_image(data: bytes, limits: ImageLimits) -> ProcessedImage:
    """Valida `data` y devuelve la imagen normalizada, reducida y sin metadatos."""
    original = _open_checked(data, limits)
    upright = ImageOps.exif_transpose(original)
    upright.info = {k: v for k, v in original.info.items() if k == "icc_profile"}
    transparent = _has_transparency(upright)
    image = _to_srgb(upright.convert("RGBA" if transparent else "RGB"))
    image.thumbnail((limits.max_side_px, limits.max_side_px), Image.Resampling.LANCZOS)
    buffer = io.BytesIO()
    if transparent:
        image.save(buffer, "PNG", optimize=True)
    else:
        image.save(
            buffer, "JPEG", quality=limits.jpeg_quality, progressive=True, optimize=True, exif=b""
        )
    encoded = buffer.getvalue()
    return ProcessedImage(
        content_type="image/png" if transparent else "image/jpeg",
        extension="png" if transparent else "jpg",
        data=encoded,
        width=image.width,
        height=image.height,
        sha256=hashlib.sha256(encoded).hexdigest(),
    )
