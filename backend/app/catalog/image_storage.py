"""Almacenamiento de las imágenes del catálogo detrás de `ImageStorage` (portado de ferrexie).

- `LocalImageStorage`: un directorio (desarrollo y pruebas); la API lo sirve en `/media` solo
  fuera de producción.
- `R2ImageStorage`: bucket PÚBLICO de Cloudflare R2 servido por un dominio con CDN.

Las claves derivan del contenido (`catalog/{product_id}/{sha256}.{ext}`): la misma imagen no se
guarda dos veces y un objeto nunca se sobrescribe con otro contenido, así la caché es inmutable.
"""

import asyncio
import base64
from functools import lru_cache
from pathlib import Path
from typing import Any, Protocol
from uuid import UUID

from app.core.config import Settings, get_settings

CACHE_CONTROL = "public, max-age=31536000, immutable"
MEDIA_PATH = "/media"


class StorageError(Exception):
    """Falla del almacenamiento (red, permisos)."""


class ImageStorage(Protocol):
    async def put(self, key: str, data: bytes, content_type: str, sha256: str) -> None: ...


def image_key(product_id: UUID, sha256: str, extension: str) -> str:
    return f"catalog/{product_id}/{sha256}.{extension}"


def public_url(base_url: str, key: str) -> str:
    return f"{base_url.rstrip('/')}/{key}"


class LocalImageStorage:
    def __init__(self, root: Path) -> None:
        self._root = root.resolve()

    def _write(self, key: str, data: bytes) -> None:
        path = (self._root / key).resolve()
        if not path.is_relative_to(self._root):  # la clave nunca sale del directorio raíz
            raise StorageError("Clave de archivo no válida")
        path.parent.mkdir(parents=True, exist_ok=True)
        try:
            with path.open("xb") as handle:  # "x": no sobrescribe
                handle.write(data)
        except FileExistsError:
            return  # misma clave = mismo contenido
        except OSError as exc:
            raise StorageError("No se pudo guardar el archivo") from exc

    async def put(self, key: str, data: bytes, content_type: str, sha256: str) -> None:
        await asyncio.to_thread(self._write, key, data)


class R2ImageStorage:
    """Cliente S3 contra el endpoint de R2: sube con checksum, `If-None-Match: *` y caché
    inmutable."""

    def __init__(self, client: Any, bucket: str) -> None:
        self._client = client
        self._bucket = bucket

    @classmethod
    def from_settings(cls, settings: Settings) -> "R2ImageStorage":
        import boto3
        from botocore.config import Config

        client = boto3.client(
            "s3",
            endpoint_url=f"https://{settings.R2_ACCOUNT_ID}.r2.cloudflarestorage.com",
            aws_access_key_id=settings.R2_ACCESS_KEY_ID,
            aws_secret_access_key=settings.R2_SECRET_ACCESS_KEY.get_secret_value(),
            region_name="auto",
            config=Config(
                signature_version="s3v4",
                retries={"max_attempts": 3, "mode": "standard"},
                connect_timeout=5,
                read_timeout=20,
                request_checksum_calculation="when_required",
                response_checksum_validation="when_required",
            ),
        )
        return cls(client, settings.R2_IMAGES_BUCKET)

    def _put(self, key: str, data: bytes, content_type: str, sha256: str) -> None:
        from botocore.exceptions import BotoCoreError, ClientError

        try:
            self._client.put_object(
                Bucket=self._bucket,
                Key=key,
                Body=data,
                ContentType=content_type,
                CacheControl=CACHE_CONTROL,
                ChecksumSHA256=base64.b64encode(bytes.fromhex(sha256)).decode(),
                IfNoneMatch="*",
            )
        except ClientError as exc:
            status = exc.response.get("ResponseMetadata", {}).get("HTTPStatusCode")
            if status in (409, 412):  # ya existe: mismo contenido
                return
            raise StorageError("No se pudo guardar el archivo") from exc
        except BotoCoreError as exc:
            raise StorageError("No se pudo guardar el archivo") from exc

    async def put(self, key: str, data: bytes, content_type: str, sha256: str) -> None:
        await asyncio.to_thread(self._put, key, data, content_type, sha256)


def build_image_storage(settings: Settings) -> ImageStorage:
    if settings.IMAGE_STORAGE == "r2":
        return R2ImageStorage.from_settings(settings)
    return LocalImageStorage(Path(settings.IMAGE_STORAGE_DIR))


@lru_cache
def get_image_storage() -> ImageStorage:
    """Dependencia de FastAPI; las pruebas pueden sustituirla."""
    return build_image_storage(get_settings())
