"""Despliegue: IP real del cliente detrás del BFF y validaciones de configuración para producción.

No usan la base de datos: una aplicación mínima con los middlewares de app/core/proxy.py y
`Settings` construido sin leer backend/.env.
"""

import base64
from typing import Any

import pytest
from fastapi import FastAPI, Request
from httpx import ASGITransport, AsyncClient
from pydantic import ValidationError

from app.catalog.image_storage import StorageNotConfiguredError, build_image_storage
from app.core.config import Settings
from app.core.proxy import install_proxy_headers

SECRET = "s" * 40
CONNECTION_IP = "203.0.113.10"  # IP del servidor de Next.js


def _app(trusted: list[str] | None = None, secret: str = SECRET) -> FastAPI:
    app = FastAPI()

    @app.get("/ip")
    async def ip(request: Request) -> dict[str, str | None]:
        return {"ip": request.client.host if request.client else None}

    install_proxy_headers(app, trusted or [], secret)
    return app


async def _ip(app: FastAPI, headers: dict[str, str]) -> str | None:
    transport = ASGITransport(app=app, client=(CONNECTION_IP, 50000))
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/ip", headers=headers)
    result: str | None = response.json()["ip"]
    return result


async def test_bff_with_secret_sets_client_ip() -> None:
    ip = await _ip(_app(), {"X-BFF-Secret": SECRET, "X-Client-IP": "198.51.100.7"})
    assert ip == "198.51.100.7"


@pytest.mark.parametrize(
    "headers",
    [
        {"X-Client-IP": "198.51.100.7"},  # sin secreto
        {"X-BFF-Secret": "otro" * 10, "X-Client-IP": "198.51.100.7"},  # secreto incorrecto
        {"X-BFF-Secret": SECRET, "X-Client-IP": "no-es-ip"},  # IP inválida
        {"X-BFF-Secret": SECRET},  # sin IP
    ],
)
async def test_bff_header_ignored_without_valid_secret_or_ip(headers: dict[str, str]) -> None:
    assert await _ip(_app(), headers) == CONNECTION_IP


async def test_bff_header_ignored_when_no_secret_configured() -> None:
    ip = await _ip(_app(secret=""), {"X-BFF-Secret": "", "X-Client-IP": "198.51.100.7"})
    assert ip == CONNECTION_IP


async def test_bff_ip_wins_over_trusted_proxy_forwarded_for() -> None:
    app = _app(trusted=[CONNECTION_IP])
    headers = {
        "X-Forwarded-For": "192.0.2.1",
        "X-BFF-Secret": SECRET,
        "X-Client-IP": "198.51.100.7",
    }
    assert await _ip(app, headers) == "198.51.100.7"
    assert await _ip(app, {"X-Forwarded-For": "192.0.2.1"}) == "192.0.2.1"


R2 = {
    "IMAGES_PUBLIC_URL": "https://images.beytcorp.com",
    "R2_ACCOUNT_ID": "account",
    "R2_IMAGES_BUCKET": "bucket",
    "R2_ACCESS_KEY_ID": "key",
    "R2_SECRET_ACCESS_KEY": "secret",
}
NO_R2 = dict.fromkeys(R2, "")


def _settings(**overrides: Any) -> Settings:
    values: dict[str, Any] = {
        "ENVIRONMENT": "production",
        "DATABASE_URL": "postgresql+asyncpg://a:b@localhost/db",
        "STAFF_DATABASE_URL": "postgresql+asyncpg://a:b@localhost/db",
        "JWT_SECRET_KEY": "j" * 40,
        "CREDENTIALS_ENCRYPTION_KEY": base64.b64encode(bytes(range(32))).decode(),
        "BFF_SHARED_SECRET": SECRET,
        "CRON_SECRET": "c" * 20,
        **R2,
    }
    values.update(overrides)
    return Settings(_env_file=None, **values)


def test_production_with_r2_is_valid() -> None:
    assert _settings().r2_configured


@pytest.mark.parametrize(
    ("overrides", "message"),
    [
        ({"R2_SECRET_ACCESS_KEY": ""}, "falta R2_SECRET_ACCESS_KEY"),
        ({"IMAGES_PUBLIC_URL": "http://images.beytcorp.com"}, "https://"),
        ({"BFF_SHARED_SECRET": ""}, "BFF_SHARED_SECRET es obligatorio"),
        ({"BFF_SHARED_SECRET": "corto"}, "al menos 32"),
        ({"CRON_SECRET": ""}, "CRON_SECRET es obligatorio"),
        ({"CRON_SECRET": "corto"}, "al menos 16"),
    ],
)
def test_production_rejects_invalid_config(overrides: dict[str, Any], message: str) -> None:
    with pytest.raises(ValidationError, match=message):
        _settings(**overrides)


@pytest.mark.parametrize("environment", ["production", "development"])
def test_starts_without_r2_but_upload_is_unavailable(environment: str) -> None:
    settings = _settings(ENVIRONMENT=environment, **NO_R2)
    assert not settings.r2_configured
    with pytest.raises(StorageNotConfiguredError):
        build_image_storage(settings)


def test_development_starts_without_bff_or_cron_secret() -> None:
    settings = _settings(ENVIRONMENT="development", BFF_SHARED_SECRET="", CRON_SECRET="")
    assert settings.ENVIRONMENT == "development"


def test_null_pool_for_vercel(monkeypatch: pytest.MonkeyPatch) -> None:
    from sqlalchemy.pool import NullPool

    from app.core import database

    monkeypatch.setattr(database, "get_settings", lambda: _settings(DB_NULL_POOL=True))
    engine = database._create_engine("postgresql+asyncpg://a:b@localhost/db", "test", 5)
    assert isinstance(engine.pool, NullPool)


@pytest.mark.parametrize("environment", ["production", "development"])
def test_rejects_partial_r2(environment: str) -> None:
    with pytest.raises(ValidationError, match="falta R2_ACCOUNT_ID"):
        _settings(ENVIRONMENT=environment, R2_ACCOUNT_ID="")
