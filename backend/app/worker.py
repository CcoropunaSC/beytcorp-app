"""Celery: proceso diario de vigencias a las 00:10 (Lima).

poetry run celery -A app.worker worker --beat --loglevel=INFO
"""

import asyncio

from celery import Celery
from celery.schedules import crontab

from app.core.config import get_settings
from app.core.database import dispose_engine

settings = get_settings()
celery_app = Celery("beytcorp", broker=settings.REDIS_URL)
celery_app.conf.update(
    timezone=settings.APP_TIMEZONE,
    task_acks_late=True,
    worker_prefetch_multiplier=1,
    beat_schedule={
        "daily-rollover": {"task": "commerce.daily", "schedule": crontab(hour=0, minute=10)},
    },
)


def _run(coro_factory: object) -> object:
    async def wrapper() -> object:
        try:
            return await coro_factory()  # type: ignore[operator]
        finally:
            # Cada tarea corre en su propio event loop: no se reutilizan conexiones entre loops.
            await dispose_engine()

    return asyncio.run(wrapper())


@celery_app.task(name="commerce.daily")  # type: ignore[untyped-decorator]
def daily_task() -> dict[str, int]:
    from app.jobs import run_daily

    return _run(run_daily)  # type: ignore[return-value]
