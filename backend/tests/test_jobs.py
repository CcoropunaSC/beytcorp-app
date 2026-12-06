"""Proceso diario expuesto para el cron de Vercel (`app/api/jobs.py`)."""

import pytest
from httpx import AsyncClient

from tests.conftest import CRON_SECRET

DAILY = "/api/v1/internal/jobs/daily"


async def test_daily_job_runs_with_cron_secret(client: AsyncClient) -> None:
    response = await client.get(DAILY, headers={"Authorization": f"Bearer {CRON_SECRET}"})
    assert response.status_code == 200, response.text
    assert set(response.json()) == {"activated", "expired"}
    # Idempotente: una segunda invocación del mismo día no falla.
    again = await client.get(DAILY, headers={"Authorization": f"Bearer {CRON_SECRET}"})
    assert again.status_code == 200


@pytest.mark.parametrize(
    "headers",
    [{}, {"Authorization": "Bearer otro-secreto"}, {"Authorization": CRON_SECRET}],
)
async def test_daily_job_rejects_missing_or_wrong_secret(
    client: AsyncClient, headers: dict[str, str]
) -> None:
    response = await client.get(DAILY, headers=headers)
    assert response.status_code == 401


async def test_daily_job_is_not_in_openapi(client: AsyncClient) -> None:
    schema = (await client.get("/api/v1/openapi.json")).json()
    assert not any(path.startswith("/api/v1/internal") for path in schema["paths"])
