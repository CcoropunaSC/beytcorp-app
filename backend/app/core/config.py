"""Configuración de la aplicación leída de variables de entorno (y de backend/.env).

Un valor obligatorio faltante o inválido impide iniciar el servicio.
"""

import base64
import binascii
from functools import lru_cache
from ipaddress import ip_network
from pathlib import Path
from typing import Annotated, Literal, Self

from pydantic import Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
REPO_DIR = BACKEND_DIR.parent

_SETTINGS_CONFIG = SettingsConfigDict(
    env_file=BACKEND_DIR / ".env",
    env_file_encoding="utf-8",
    case_sensitive=True,
    extra="ignore",
    # Un valor inválido no se repite en el error de arranque: puede ser una clave o contraseña.
    hide_input_in_errors=True,
)

Environment = Literal["development", "test", "staging", "production"]


class Settings(BaseSettings):
    model_config = _SETTINGS_CONFIG

    # Aplicación
    APP_NAME: str = "Beytcorp Central API"
    APP_VERSION: str = "0.1.0"
    ENVIRONMENT: Environment = "production"
    APP_TIMEZONE: str = "America/Lima"
    LOG_LEVEL: Literal["DEBUG", "INFO", "WARNING", "ERROR"] = "INFO"
    LOG_JSON: bool = True

    # Base de datos. Rol del portal y de lo público: sin BYPASSRLS (RLS por cliente).
    DATABASE_URL: SecretStr
    DB_POOL_SIZE: int = Field(default=5, ge=1)
    DB_MAX_OVERFLOW: int = Field(default=10, ge=0)
    DB_POOL_PRE_PING: bool = True
    DB_ECHO: bool = False
    # Sin pool de conexiones: cada petición abre y cierra las suyas. Necesario en Vercel (funciones
    # sin servidor), donde una conexión no debe sobrevivir entre invocaciones.
    DB_NULL_POOL: bool = False
    # Rol del staff, la integración y los procesos: BYPASSRLS; cada cambio se audita.
    STAFF_DATABASE_URL: SecretStr

    # Tokens de acceso (15 minutos) y sesiones con refresco rotativo.
    JWT_SECRET_KEY: SecretStr = Field(min_length=32)
    JWT_ALGORITHM: Literal["HS256", "HS384", "HS512"] = "HS256"
    JWT_ISSUER: str = "beytcorp-central"
    JWT_AUDIENCE: str = "beytcorp-web"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=15, ge=1, le=60)
    JWT_LEEWAY_SECONDS: int = Field(default=30, ge=0, le=120)
    REFRESH_TOKEN_EXPIRE_DAYS: int = Field(default=7, ge=1, le=30)
    SESSION_MAX_DAYS: int = Field(default=30, ge=1, le=90)

    # Bloqueo temporal tras intentos fallidos (por cuenta e IP).
    LOGIN_LOCKOUT_WINDOW_MINUTES: int = Field(default=15, ge=1)
    LOGIN_MAX_FAILURES_PER_EMAIL: int = Field(default=5, ge=1)
    LOGIN_MAX_FAILURES_PER_IP: int = Field(default=50, ge=1)

    # Idempotency-Key: vigencia de una clave y espera máxima si otra petición sigue en curso.
    IDEMPOTENCY_KEY_TTL_HOURS: int = Field(default=24, ge=1, le=168)
    IDEMPOTENCY_WAIT_SECONDS: int = Field(default=5, ge=1, le=30)

    # CORS: vacío por defecto. El navegador llama a la API a través del BFF de Next.js.
    CORS_ORIGINS: Annotated[list[str], NoDecode] = []
    # Proxies de confianza (IPs o redes CIDR): solo a ellos se les cree X-Forwarded-For.
    TRUSTED_PROXIES: Annotated[list[str], NoDecode] = []
    # Secreto compartido con el BFF de Next.js: con él, la API acepta la IP del navegador que el
    # BFF envía en X-Client-IP (app/core/proxy.py). Obligatorio en producción.
    BFF_SHARED_SECRET: SecretStr = SecretStr("")

    # Proceso diario de vigencias: el cron de Vercel llama a /api/v1/internal/jobs/daily con
    # `Authorization: Bearer <CRON_SECRET>`. Obligatorio en producción; vacío, el endpoint no existe
    # (404) y el proceso se ejecuta a mano con `python -m app.jobs daily`.
    CRON_SECRET: SecretStr = SecretStr("")

    # Cifrado AES-256-GCM de secretos (app/core/crypto.py). Hoy ningún dato lo usa; se conserva
    # para una futura pasarela de pagos. 32 bytes en base64; rotación con versiones anteriores.
    CREDENTIALS_ENCRYPTION_KEY: SecretStr
    CREDENTIALS_ENCRYPTION_KEY_VERSION: int = Field(default=1, ge=1, le=32767)
    CREDENTIALS_ENCRYPTION_PREVIOUS_KEYS: SecretStr = SecretStr("")

    # Período de gracia tras el vencimiento de un periodo pagado (política §4.3): días fijos con
    # acceso; no amplía el periodo y la renovación cuenta desde el vencimiento original.
    GRACE_DAYS: int = Field(default=3, ge=0, le=30)
    # BC-23: días (calendario, Lima) tras registrar un periodo en los que aún se puede anular.
    VOID_WINDOW_DAYS: int = Field(default=3, ge=0, le=30)

    # Imágenes del catálogo (capturas de cada SaaS en la landing): siempre en un bucket público de
    # Cloudflare R2 servido por su dominio (CDN). Opcional: sin R2 la API arranca y solo la subida
    # de capturas responde 503 (la landing muestra una portada genérica a los SaaS sin capturas).
    IMAGES_PUBLIC_URL: str = ""
    R2_ACCOUNT_ID: str = ""
    R2_IMAGES_BUCKET: str = ""
    R2_ACCESS_KEY_ID: str = ""
    R2_SECRET_ACCESS_KEY: SecretStr = SecretStr("")
    # 4 MB: Vercel rechaza cuerpos de más de 4,5 MB (la consola reduce antes las más grandes).
    IMAGE_MAX_UPLOAD_BYTES: int = Field(default=4_194_304, ge=1024, le=20_971_520)
    IMAGE_MAX_PIXELS: int = Field(default=40_000_000, ge=1_000_000, le=200_000_000)
    IMAGE_MAX_SIDE_PX: int = Field(default=2400, ge=400, le=4000)
    IMAGE_JPEG_QUALITY: int = Field(default=85, ge=60, le=95)

    @field_validator("CORS_ORIGINS", "TRUSTED_PROXIES", mode="before")
    @classmethod
    def _split_list(cls, value: object) -> object:
        if isinstance(value, str):
            return [item.strip() for item in value.split(",") if item.strip()]
        return value

    @field_validator("TRUSTED_PROXIES")
    @classmethod
    def _validate_proxies(cls, value: list[str]) -> list[str]:
        for proxy in value:
            try:
                ip_network(proxy)
            except ValueError as exc:
                raise ValueError(
                    f"TRUSTED_PROXIES: '{proxy}' no es una IP ni una red CIDR"
                ) from exc
        return value

    @field_validator("CREDENTIALS_ENCRYPTION_KEY")
    @classmethod
    def _validate_encryption_key(cls, value: SecretStr) -> SecretStr:
        decode_key(value.get_secret_value(), "CREDENTIALS_ENCRYPTION_KEY")
        return value

    @field_validator("CREDENTIALS_ENCRYPTION_PREVIOUS_KEYS")
    @classmethod
    def _validate_previous_keys(cls, value: SecretStr) -> SecretStr:
        parse_previous_keys(value.get_secret_value())
        return value

    @model_validator(mode="after")
    def _validate_key_ring(self) -> Self:
        self.encryption_keys()  # versión vigente repetida en las anteriores → no arranca
        return self

    @model_validator(mode="after")
    def _validate_image_storage(self) -> Self:
        values = self._r2_values()
        missing = [name for name, value in values.items() if not value]
        if missing and len(missing) < len(values):  # a medias: casi seguro un olvido
            raise ValueError(
                "Las imágenes se guardan en Cloudflare R2: falta " + ", ".join(missing)
            )
        if self.IMAGES_PUBLIC_URL and not self.IMAGES_PUBLIC_URL.startswith("https://"):
            raise ValueError("IMAGES_PUBLIC_URL debe ser https:// (el dominio público del bucket)")
        return self

    def _r2_values(self) -> dict[str, str]:
        return {
            "IMAGES_PUBLIC_URL": self.IMAGES_PUBLIC_URL,
            "R2_ACCOUNT_ID": self.R2_ACCOUNT_ID,
            "R2_IMAGES_BUCKET": self.R2_IMAGES_BUCKET,
            "R2_ACCESS_KEY_ID": self.R2_ACCESS_KEY_ID,
            "R2_SECRET_ACCESS_KEY": self.R2_SECRET_ACCESS_KEY.get_secret_value(),
        }

    @property
    def r2_configured(self) -> bool:
        """R2 completo: la validación garantiza que es todo o nada."""
        return all(self._r2_values().values())

    @model_validator(mode="after")
    def _validate_cron_secret(self) -> Self:
        secret = self.CRON_SECRET.get_secret_value()
        if secret and len(secret) < 16:
            raise ValueError("CRON_SECRET debe tener al menos 16 caracteres")
        if self.is_production and not secret:
            raise ValueError("En producción CRON_SECRET es obligatorio")
        return self

    @model_validator(mode="after")
    def _validate_bff_secret(self) -> Self:
        secret = self.BFF_SHARED_SECRET.get_secret_value()
        if secret and len(secret) < 32:
            raise ValueError("BFF_SHARED_SECRET debe tener al menos 32 caracteres")
        if self.is_production and not secret:
            raise ValueError("En producción BFF_SHARED_SECRET es obligatorio")
        return self

    def encryption_keys(self) -> dict[int, bytes]:
        """Claves de cifrado por versión: las anteriores (solo descifran) y la vigente."""
        keys = parse_previous_keys(self.CREDENTIALS_ENCRYPTION_PREVIOUS_KEYS.get_secret_value())
        if self.CREDENTIALS_ENCRYPTION_KEY_VERSION in keys:
            raise ValueError("CREDENTIALS_ENCRYPTION_PREVIOUS_KEYS repite la versión vigente")
        current = self.CREDENTIALS_ENCRYPTION_KEY.get_secret_value()
        keys[self.CREDENTIALS_ENCRYPTION_KEY_VERSION] = decode_key(current, "vigente")
        return keys

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == "production"


def decode_key(encoded: str, label: str) -> bytes:
    """Clave AES-256 en base64. El mensaje de error nunca incluye el valor."""
    try:
        key = base64.b64decode(encoded.strip(), validate=True)
    except (binascii.Error, ValueError) as exc:
        raise ValueError(f"Clave de cifrado {label}: no es base64 válido") from exc
    if len(key) != 32:
        raise ValueError(f"Clave de cifrado {label}: debe tener 32 bytes")
    return key


def parse_previous_keys(raw: str) -> dict[int, bytes]:
    """`"1:base64,2:base64"` → {1: clave, 2: clave}. Vacío: sin claves anteriores."""
    keys: dict[int, bytes] = {}
    for item in (part.strip() for part in raw.split(",")):
        if not item:
            continue
        version, sep, encoded = item.partition(":")
        if not sep or not version.strip().isdigit() or int(version) < 1:
            raise ValueError("CREDENTIALS_ENCRYPTION_PREVIOUS_KEYS: use versión:clave")
        if int(version) in keys:
            raise ValueError("CREDENTIALS_ENCRYPTION_PREVIOUS_KEYS: versión repetida")
        keys[int(version)] = decode_key(encoded, f"versión {int(version)}")
    return keys


class MigrationSettings(BaseSettings):
    """Solo lo que necesita Alembic, para migrar sin configurar secretos de la API."""

    model_config = _SETTINGS_CONFIG

    MIGRATIONS_DATABASE_URL: SecretStr
    APP_DB_ROLE: str = Field(default="beytcorp_app", pattern=r"^[a-z_][a-z0-9_]*$")
    STAFF_DB_ROLE: str = Field(default="beytcorp_staff", pattern=r"^[a-z_][a-z0-9_]*$")
    BASELINE_SCHEMA_PATH: Path = REPO_DIR / ".claude" / "db" / "schema.sql"


@lru_cache
def get_settings() -> Settings:
    return Settings()
