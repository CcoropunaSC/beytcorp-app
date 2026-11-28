"""Catálogo y planes (BC-03, BC-05, BC-06, BC-08)."""

import uuid

import asyncpg
from httpx import AsyncClient

from tests.conftest import ProductFixture, create_customer, create_tenancy

PLANS = "/api/v1/admin/plans"


def _plan_body(product: ProductFixture, **overrides: object) -> dict[str, object]:
    body: dict[str, object] = {
        "product_id": str(product.id),
        "code": f"p_{uuid.uuid4().hex[:6]}",
        "rank": 40,
        "name": "Ultra",
        "prices": [{"billing_cycle": "monthly", "price": "800.00"}],
    }
    return body | overrides


async def test_plan_must_respect_commercial_order(
    client: AsyncClient, owner: dict[str, str], product: ProductFixture
) -> None:
    # Rank 15 (entre basic y pro) más caro que pro: viola el orden con el superior.
    body = _plan_body(product, rank=15, prices=[{"billing_cycle": "monthly", "price": "250.00"}])
    response = await client.post(PLANS, headers=owner, json=body)
    assert response.status_code == 422
    assert response.json()["code"] == "BC-08"
    assert "Pro" in response.json()["detail"]


async def test_rank_and_code_unique_per_product(
    client: AsyncClient, owner: dict[str, str], product: ProductFixture
) -> None:
    response = await client.post(PLANS, headers=owner, json=_plan_body(product, rank=10))
    assert response.status_code == 409
    assert response.json()["code"] == "plan_rank_taken"
    response = await client.post(PLANS, headers=owner, json=_plan_body(product, code="basic"))
    assert response.json()["code"] == "plan_code_taken"


async def test_plan_configuration_is_immutable(
    owner_conn: asyncpg.Connection, product: ProductFixture
) -> None:
    plan_id = uuid.UUID(product.plans["basic"]["id"])
    try:
        await owner_conn.execute("UPDATE commerce.plans SET rank = 99 WHERE id = $1", plan_id)
        raise AssertionError("debió fallar")
    except asyncpg.CheckViolationError as exc:
        assert "immutable" in str(exc)
    # El precio se edita (política §9), pero no el plan ni el ciclo al que pertenece.
    try:
        await owner_conn.execute(
            "UPDATE commerce.plan_prices SET billing_cycle = 'quarterly' WHERE plan_id = $1 "
            "AND billing_cycle = 'monthly'",
            plan_id,
        )
        raise AssertionError("debió fallar")
    except asyncpg.CheckViolationError:
        pass


async def test_plan_prices_are_editable_and_keep_registered_periods(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    """Política §9: el nuevo precio rige para lo que se registre después; un periodo ya
    registrado conserva el suyo. El orden comercial (BC-08) se sigue validando."""
    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["basic"])
    plan_id = product.plans["basic"]["id"]
    url = f"{PLANS}/{plan_id}/prices"
    too_high = await client.put(
        url, headers=owner, json={"prices": [{"billing_cycle": "monthly", "price": "250.00"}]}
    )
    assert too_high.status_code == 422 and too_high.json()["code"] == "BC-08"  # Pro cuesta 200
    other = await client.put(
        url, headers=owner, json={"prices": [{"billing_cycle": "quarterly", "price": "250.00"}]}
    )
    assert other.json()["code"] == "cycle_not_offered"
    updated = await client.put(
        url, headers=owner, json={"prices": [{"billing_cycle": "monthly", "price": "120.00"}]}
    )
    assert updated.status_code == 200, updated.text
    monthly = next(p for p in updated.json()["prices"] if p["billing_cycle"] == "monthly")
    assert monthly["price"] == "120.00"
    detail = (await client.get(f"/api/v1/admin/tenancies/{tenancy['id']}", headers=owner)).json()
    assert detail["subscription"]["price"] == "100.00"  # el periodo registrado no cambia
    preview = await client.get(
        f"/api/v1/admin/tenancies/{tenancy['id']}/subscriptions/preview",
        headers=owner,
        params={"operation": "renew"},
    )
    assert preview.json()["amount_due"] == "120.00"  # la renovación usa el vigente


async def test_update_plan_visible_fields_only(
    client: AsyncClient, owner: dict[str, str], product: ProductFixture
) -> None:
    plan_id = product.plans["basic"]["id"]
    response = await client.patch(
        f"{PLANS}/{plan_id}", headers=owner, json={"name": "Inicial", "is_public": False}
    )
    assert response.status_code == 200
    assert response.json()["name"] == "Inicial"
    response = await client.patch(f"{PLANS}/{plan_id}", headers=owner, json={"rank": 5})
    assert response.status_code == 422


async def test_plan_in_use_is_not_deleted(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    customer = await create_customer(owner_conn)
    await create_tenancy(client, owner, customer.id, product.plans["pro"])
    response = await client.delete(f"{PLANS}/{product.plans['pro']['id']}", headers=owner)
    assert response.status_code == 409
    created = await client.post(PLANS, headers=owner, json=_plan_body(product))
    assert (
        await client.delete(f"{PLANS}/{created.json()['id']}", headers=owner)
    ).status_code == 204


async def test_product_with_plans_is_retired_not_deleted(
    client: AsyncClient, owner: dict[str, str], product: ProductFixture
) -> None:
    response = await client.delete(f"/api/v1/admin/products/{product.id}", headers=owner)
    assert response.status_code == 409
    response = await client.patch(
        f"/api/v1/admin/products/{product.id}", headers=owner, json={"status": "retired"}
    )
    assert response.status_code == 200
    assert (await client.get(f"/api/v1/public/products/{product.code}")).status_code == 404


async def test_catalog_permissions(
    client: AsyncClient, owner_conn: asyncpg.Connection, product: ProductFixture
) -> None:
    assert (await client.get(PLANS)).status_code == 401
    customer = await create_customer(owner_conn)
    assert (await client.get(PLANS, headers=customer.admin)).status_code == 403
