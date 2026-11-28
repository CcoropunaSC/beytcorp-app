"""Arranque: migraciones, salud, catálogo público y un SaaS completo creado por la API."""

from httpx import AsyncClient

from tests.conftest import ProductFixture


async def test_health(client: AsyncClient) -> None:
    response = await client.get("/health/ready")
    assert response.status_code == 200
    assert response.headers["x-request-id"]


async def test_public_catalog_shows_published_product(
    client: AsyncClient, product: ProductFixture
) -> None:
    response = await client.get(f"/api/v1/public/products/{product.code}")
    assert response.status_code == 200, response.text
    body = response.json()
    assert [p["code"] for p in body["plans"]] == ["basic", "pro", "enterprise"]
    assert response.headers["cache-control"].startswith("public")
