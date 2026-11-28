"""Punto de entrada de la API: `uvicorn app.main:app`."""

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api import health
from app.api.v1.router import api_router
from app.catalog.image_storage import MEDIA_PATH
from app.core.config import Settings, get_settings
from app.core.database import dispose_engine
from app.core.errors import register_exception_handlers
from app.core.idempotency import REPLAYED_HEADER
from app.core.logging import setup_logging
from app.core.middleware import RequestContextMiddleware
from app.core.proxy import install_proxy_headers

logger = logging.getLogger(__name__)

API_PREFIX = "/api/v1"


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings = get_settings()
    logger.info(
        "startup", extra={"app_version": settings.APP_VERSION, "environment": settings.ENVIRONMENT}
    )
    yield
    await dispose_engine()


def create_app(settings: Settings | None = None) -> FastAPI:
    """Construye la aplicación. `settings` permite a las pruebas variar la configuración."""
    settings = settings or get_settings()
    setup_logging(settings)
    docs_enabled = not settings.is_production
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        lifespan=lifespan,
        openapi_url=f"{API_PREFIX}/openapi.json" if docs_enabled else None,
        docs_url=f"{API_PREFIX}/docs" if docs_enabled else None,
        redoc_url=None,
    )
    register_exception_handlers(app)
    if settings.CORS_ORIGINS:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=settings.CORS_ORIGINS,
            allow_credentials=True,
            allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
            allow_headers=["Authorization", "Content-Type", "Idempotency-Key", "X-Request-ID"],
            expose_headers=["X-Request-ID", REPLAYED_HEADER],
        )
    app.add_middleware(RequestContextMiddleware)
    install_proxy_headers(app, settings.TRUSTED_PROXIES)
    app.include_router(health.router)
    app.include_router(api_router, prefix=API_PREFIX)
    _mount_local_media(app, settings)
    return app


def _mount_local_media(app: FastAPI, settings: Settings) -> None:
    """Imágenes del catálogo en desarrollo y pruebas. En producción las sirve el CDN de R2."""
    if settings.IMAGE_STORAGE != "local" or settings.is_production:
        return
    directory = Path(settings.IMAGE_STORAGE_DIR)
    directory.mkdir(parents=True, exist_ok=True)
    app.mount(MEDIA_PATH, StaticFiles(directory=directory), name="media")


app = create_app()
