"""Portal de clientes: aislamiento por organización y solo lectura de sus suscripciones (BC-02)."""

from httpx import AsyncClient

from tests.conftest import CustomerFixture, ProductFixture, create_tenancy

PORTAL = "/api/v1/portal"


async def _tenancy(
    client: AsyncClient,
    owner: dict[str, str],
    customer: CustomerFixture,
    product: ProductFixture,
    plan: str = "basic",
) -> dict:
    return await create_tenancy(client, owner, customer.id, product.plans[plan])


async def test_customer_only_sees_its_own_data(
    client: AsyncClient,
    owner: dict[str, str],
    product: ProductFixture,
    customer_a: CustomerFixture,
    customer_b: CustomerFixture,
) -> None:
    tenancy = await _tenancy(client, owner, customer_a, product)
    mine = await client.get(f"{PORTAL}/tenancies", headers=customer_a.admin)
    assert [t["id"] for t in mine.json()] == [tenancy["id"]]
    assert (await client.get(f"{PORTAL}/tenancies", headers=customer_b.admin)).json() == []
    # Otra organización recibe 404 (nunca 403) aunque conozca el id (RLS).
    other = await client.get(f"{PORTAL}/tenancies/{tenancy['id']}", headers=customer_b.admin)
    assert other.status_code == 404
    payments = await client.get(f"{PORTAL}/payments", headers=customer_b.admin)
    assert payments.json()["total"] == 0
    account = (await client.get(f"{PORTAL}/account", headers=customer_b.admin)).json()
    assert account["id"] == str(customer_b.id)


async def test_staff_cannot_use_portal_and_customer_cannot_use_admin(
    client: AsyncClient, owner: dict[str, str], customer_a: CustomerFixture
) -> None:
    assert (await client.get(f"{PORTAL}/tenancies", headers=owner)).status_code == 403
    assert (
        await client.get("/api/v1/admin/customers", headers=customer_a.admin)
    ).status_code == 403


async def test_portal_has_no_orders_or_payment_reports(
    client: AsyncClient,
    owner: dict[str, str],
    product: ProductFixture,
    customer_a: CustomerFixture,
) -> None:
    """Las renovaciones y cambios se coordinan fuera del sistema; el portal solo consulta."""
    tenancy = await _tenancy(client, owner, customer_a, product)
    gone = {404, 405}
    order = await client.post(
        f"{PORTAL}/orders",
        headers=customer_a.admin,
        json={"tenancy_id": tenancy["id"], "kind": "renewal"},
    )
    assert order.status_code in gone
    preview = await client.get(
        f"{PORTAL}/tenancies/{tenancy['id']}/preview",
        headers=customer_a.admin,
        params={"kind": "renewal"},
    )
    assert preview.status_code in gone
    assert (await client.get("/api/v1/admin/orders", headers=owner)).status_code in gone
    detail = await client.get(f"{PORTAL}/tenancies/{tenancy['id']}", headers=customer_a.admin)
    assert detail.status_code == 200


async def test_portal_has_no_user_management(
    client: AsyncClient, customer_a: CustomerFixture
) -> None:
    """BC-21: la empresa tiene un único usuario; el portal no crea, edita ni elimina usuarios."""
    body = {"email": "nuevo@empresa.pe", "full_name": "Nuevo", "temporary_password": "Clave12345"}
    assert (
        await client.post(f"{PORTAL}/users", headers=customer_a.admin, json=body)
    ).status_code == 404
    assert (await client.get(f"{PORTAL}/users", headers=customer_a.admin)).status_code == 404
    user = f"{PORTAL}/users/{customer_a.admin_id}"
    assert (await client.delete(user, headers=customer_a.admin)).status_code == 404
    me = await client.get("/api/v1/auth/me", headers=customer_a.admin)
    assert "portal_users" not in me.json()["permissions"]


async def test_account_contact_update(client: AsyncClient, customer_a: CustomerFixture) -> None:
    response = await client.patch(
        f"{PORTAL}/account", headers=customer_a.admin, json={"phone": "987654321"}
    )
    assert response.status_code == 200 and response.json()["phone"] == "987654321"
    forbidden = await client.patch(
        f"{PORTAL}/account", headers=customer_a.admin, json={"legal_name": "Otra"}
    )
    assert forbidden.status_code == 422
