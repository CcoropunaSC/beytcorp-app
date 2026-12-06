"""Procesos de la central. En Vercel los ejecuta su cron (`app/api/jobs.py`); a mano:

    poetry run python -m app.jobs daily      # vigencias (BC-19)

Es idempotente.
"""

import asyncio
import logging
import sys

from app.commerce.subscription_service import roll_subscriptions
from app.core.config import get_settings
from app.core.database import dispose_engine, get_staff_sessionmaker
from app.core.logging import setup_logging
from app.shared.clock import get_clock

logger = logging.getLogger(__name__)


async def run_daily() -> dict[str, int]:
    clock = get_clock()
    async with get_staff_sessionmaker()() as session, session.begin():
        rolled = await roll_subscriptions(session, clock)
    return {"activated": rolled.activated, "expired": rolled.expired}


async def _main(command: str) -> None:
    setup_logging(get_settings())
    try:
        jobs = {"daily": run_daily}
        result: object = await jobs[command]()
    finally:
        await dispose_engine()
    print(result)


if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] != "daily":
        raise SystemExit("Uso: python -m app.jobs daily")
    asyncio.run(_main(sys.argv[1]))
