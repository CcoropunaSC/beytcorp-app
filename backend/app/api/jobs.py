"""Procesos programados expuestos para el cron de Vercel.

Vercel no ejecuta procesos permanentes (no hay worker): su cron llama por GET a estas rutas con
`Authorization: Bearer <CRON_SECRET>`. Sin `CRON_SECRET` configurado las rutas responden 404. Los
procesos son idempotentes: Vercel puede, ocasionalmente, invocar dos veces el mismo horario.
Fuera de Vercel se ejecutan a mano: `python -m app.jobs daily`.
"""

import hmac
import logging

from fastapi import APIRouter, Depends, Header

from app.core.config import Settings, get_settings
from app.core.errors import AuthenticationError, NotFoundError
from app.jobs import run_daily

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/internal/jobs", include_in_schema=False)


def _require_cron_secret(
    authorization: str | None = Header(default=None),
    settings: Settings = Depends(get_settings),
) -> None:
    secret = settings.CRON_SECRET.get_secret_value()
    if not secret:
        raise NotFoundError("No existe.")
    expected = f"Bearer {secret}".encode()
    if not authorization or not hmac.compare_digest(authorization.encode(), expected):
        raise AuthenticationError("Credencial del cron inválida.")


@router.get("/daily", dependencies=[Depends(_require_cron_secret)])
async def daily() -> dict[str, int]:
    """Vigencias (BC-19): activa suscripciones programadas y marca las vencidas."""
    result = await run_daily()
    logger.info("daily_job", extra=result)
    return result
