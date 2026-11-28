"""Sondas de salud para el orquestador de contenedores."""

from typing import Literal

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy import text

from app.core.config import Settings, get_settings
from app.core.database import get_engine

router = APIRouter(prefix="/health", tags=["health"])


class HealthResponse(BaseModel):
    status: Literal["ok", "unavailable"]
    environment: str
    version: str


@router.get("")
async def liveness(settings: Settings = Depends(get_settings)) -> HealthResponse:
    """El proceso responde. No consulta dependencias."""
    return HealthResponse(
        status="ok", environment=settings.ENVIRONMENT, version=settings.APP_VERSION
    )


@router.get("/ready", response_model=HealthResponse, responses={503: {"model": HealthResponse}})
async def readiness(settings: Settings = Depends(get_settings)) -> HealthResponse | JSONResponse:
    """La API puede atender: la base de datos responde."""
    try:
        async with get_engine().connect() as connection:
            await connection.execute(text("SELECT 1"))
    except Exception:
        body = HealthResponse(
            status="unavailable", environment=settings.ENVIRONMENT, version=settings.APP_VERSION
        )
        return JSONResponse(body.model_dump(), status_code=503)
    return HealthResponse(
        status="ok", environment=settings.ENVIRONMENT, version=settings.APP_VERSION
    )
