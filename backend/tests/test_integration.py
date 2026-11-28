"""Integración con los SaaS por consulta: la central no se conecta a ningún SaaS; cada SaaS trae
su licencia con su API key (`contracts/integration.md`)."""

import uuid
from datetime import datetime, timedelta

import asyncpg
from httpx import AsyncClient

from tests.conftest import ProductFixture, create_customer, create_tenancy


async def _configure(client: AsyncClient, owner: dict[str, str], product: ProductFixture) -> str:
    base = f"/api/v1/admin/products/{product.id}/integration"
    response = await client.post(f"{base}/api-key", headers=owner)
    assert response.status_code == 200, response.text
    api_key: str = response.json()["value"]
    return api_key


async def test_license_has_tenant_data_and_no_features(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    """El SaaS crea el tenant con los datos de la licencia; los límites los define el SaaS."""
    headers = {"Authorization": f"Bearer {await _configure(client, owner, product)}"}
    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["pro"])
    response = await client.get(
        f"/api/v1/integration/tenancies/{tenancy['id']}/license", headers=headers
    )
    assert response.status_code == 200, response.text
    license_ = response.json()
    assert license_["tenant_id"] == tenancy["id"] and license_["version"] == 1
    assert license_["tenant"]["id"] == tenancy["id"]
    tax_id = await owner_conn.fetchval(
        "SELECT tax_id FROM crm.customers WHERE id = $1", customer.id
    )
    assert license_["tenant"]["tax_id"] == tax_id and license_["tenant"]["tax_id_type"] == "ruc"
    assert license_["tenant"]["legal_name"]
    assert license_["subscription"]["plan_code"] == "pro"
    assert license_["subscription"]["billing_cycle"] == "monthly"
    ends = datetime.fromisoformat(license_["subscription"]["ends_on"]).date()
    assert license_["access_until"] == (ends + timedelta(days=3)).isoformat()  # con la gracia
    assert "features" not in license_ and "status" not in license_
    # La primera consulta marca la tenencia como recibida por el SaaS (se ve en la consola).
    detail = (await client.get(f"/api/v1/admin/tenancies/{tenancy['id']}", headers=owner)).json()
    assert detail["provisioned_at"] is not None


async def test_changes_bump_version_and_updated_since(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    headers = {"Authorization": f"Bearer {await _configure(client, owner, product)}"}
    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["basic"])
    listed = await client.get("/api/v1/integration/licenses", headers=headers)
    assert tenancy["id"] in [item["tenant_id"] for item in listed.json()]
    since = await owner_conn.fetchval("SELECT now()")
    unchanged = await client.get(
        "/api/v1/integration/licenses",
        headers=headers,
        params={"updated_since": since.isoformat()},
    )
    assert tenancy["id"] not in [item["tenant_id"] for item in unchanged.json()]
    voided = await client.post(
        f"/api/v1/admin/tenancies/{tenancy['id']}/subscriptions/void-last",
        headers=owner,
        json={"reason": "Periodo registrado por error"},
    )
    assert voided.status_code == 200, voided.text
    changed = await client.get(
        "/api/v1/integration/licenses",
        headers=headers,
        params={"updated_since": since.isoformat()},
    )
    mine = [item for item in changed.json() if item["tenant_id"] == tenancy["id"]]
    assert len(mine) == 1 and mine[0]["version"] == 2
    assert mine[0]["subscription"] is None and mine[0]["access_until"] is None


async def test_customer_rename_bumps_license(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    headers = {"Authorization": f"Bearer {await _configure(client, owner, product)}"}
    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["basic"])
    renamed = await client.patch(
        f"/api/v1/admin/customers/{customer.id}",
        headers=owner,
        json={"trade_name": "Nombre Nuevo"},
    )
    assert renamed.status_code == 200, renamed.text
    license_ = (
        await client.get(f"/api/v1/integration/tenancies/{tenancy['id']}/license", headers=headers)
    ).json()
    assert license_["version"] == 2 and license_["tenant"]["trade_name"] == "Nombre Nuevo"


async def test_saas_api_rejects_invalid_key(client: AsyncClient) -> None:
    for headers in ({}, {"Authorization": "Bearer bk_falsa"}):
        response = await client.get("/api/v1/integration/licenses", headers=headers)
        assert response.status_code == 401


async def test_retired_integration_endpoints_are_gone(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    """Sin webhooks ni reporte de consumo: la central no envía ni recibe nada más."""
    headers = {"Authorization": f"Bearer {await _configure(client, owner, product)}"}
    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["basic"])
    usage = await client.put(
        f"/api/v1/integration/tenancies/{tenancy['id']}/usage",
        headers=headers,
        json={"usage": {"max_active_users": 1}},
    )
    assert usage.status_code in (404, 405)
    base = f"/api/v1/admin/products/{product.id}/integration"
    for path in ("/webhook", "/secret", "/ping"):
        response = await client.post(base + path, headers=owner)
        assert response.status_code in (404, 405), path


async def test_saas_cannot_read_other_saas_tenants(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    from tests.conftest import create_product

    other = await create_product(client, owner)
    other_key = await _configure(client, owner, other)
    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["basic"])
    response = await client.get(
        f"/api/v1/integration/tenancies/{tenancy['id']}/license",
        headers={"Authorization": f"Bearer {other_key}"},
    )
    assert response.status_code == 404


async def test_rotating_api_key_invalidates_previous(
    client: AsyncClient, owner: dict[str, str], product: ProductFixture
) -> None:
    old_key = await _configure(client, owner, product)
    await client.post(f"/api/v1/admin/products/{product.id}/integration/api-key", headers=owner)
    response = await client.get(
        "/api/v1/integration/licenses", headers={"Authorization": f"Bearer {old_key}"}
    )
    assert response.status_code == 401


async def test_api_key_never_returned_in_plain(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    api_key = await _configure(client, owner, product)
    status = (
        await client.get(f"/api/v1/admin/products/{product.id}/integration", headers=owner)
    ).json()
    assert status["api_key_prefix"] == api_key[:10] and "value" not in status
    assert "webhook_url" not in status
    stored = await owner_conn.fetchval(
        "SELECT api_key_hash FROM integration.product_credentials WHERE product_id = $1",
        product.id,
    )
    assert len(stored) == 64 and api_key not in stored
    customer = await create_customer(owner_conn)
    assert (
        await client.get(f"/api/v1/admin/products/{product.id}/integration", headers=customer.admin)
    ).status_code == 403


async def test_import_existing_tenancy_keeps_id_and_bumps_license(
    owner_conn: asyncpg.Connection, product: ProductFixture
) -> None:
    from app.audit.service import SYSTEM
    from app.commerce import tenancy_service
    from app.commerce.schemas import TenancyCreate
    from app.core.database import get_staff_sessionmaker
    from app.shared.clock import get_clock

    customer = await create_customer(owner_conn)
    owner_id = await owner_conn.fetchval("SELECT id FROM iam.users WHERE role = 'owner' LIMIT 1")
    if owner_id is None:
        from tests.conftest import create_user

        owner_id = await create_user(owner_conn, None, "owner")
    tenant_id = uuid.uuid4()
    clock = get_clock()
    data = TenancyCreate(
        customer_id=customer.id,
        plan_id=product.plans["pro"]["id"],
        billing_cycle="monthly",
        payment={"method": "other", "paid_on": clock.today().isoformat()},
    )
    async with get_staff_sessionmaker()() as session, session.begin():
        result = await tenancy_service.import_tenancy(
            session, SYSTEM, clock, tenant_id, data, owner_id
        )
    assert result.id == tenant_id
    row = await owner_conn.fetchrow(
        "SELECT provisioned_at, license_version FROM commerce.tenancies WHERE id = $1", tenant_id
    )
    assert row["provisioned_at"] is not None and row["license_version"] == 2
