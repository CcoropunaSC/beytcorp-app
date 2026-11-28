"""Autenticación (staff y portal) y gestión de clientes (BC-01, BC-21)."""

import uuid

import asyncpg
import pytest
from httpx import AsyncClient

from tests.conftest import (
    PASSWORD,
    ProductFixture,
    create_customer,
    create_tenancy,
    create_user,
    random_ruc,
    unique_email,
)


async def _login(client: AsyncClient, email: str, password: str = PASSWORD) -> dict:
    response = await client.post("/api/v1/auth/login", json={"email": email, "password": password})
    return {"status": response.status_code, **response.json()}


async def test_portal_login_me_and_refresh(
    client: AsyncClient, owner_conn: asyncpg.Connection
) -> None:
    email = unique_email("portal")
    customer = await create_customer(owner_conn, admin_email=email, admin_password=PASSWORD)
    tokens = await _login(client, email)
    assert tokens["status"] == 200 and tokens["user"]["customer_id"] == str(customer.id)
    me = await client.get(
        "/api/v1/auth/me", headers={"Authorization": f"Bearer {tokens['access_token']}"}
    )
    assert me.json()["customer"]["id"] == str(customer.id)
    assert (
        "portal_subscriptions" in me.json()["permissions"]
        and "customers" not in me.json()["permissions"]
    )
    refreshed = await client.post(
        "/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]}
    )
    assert refreshed.status_code == 200
    reused = await client.post(
        "/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]}
    )
    assert reused.status_code == 401


async def test_wrong_password_and_lockout(
    client: AsyncClient, owner_conn: asyncpg.Connection
) -> None:
    email = unique_email("staff")
    await create_user(owner_conn, None, "owner", email=email, password=PASSWORD)
    for _ in range(5):
        assert (await _login(client, email, "incorrecta"))["status"] == 401
    assert (await _login(client, email))["status"] == 429


async def test_must_change_password_blocks_until_changed(
    client: AsyncClient, owner_conn: asyncpg.Connection
) -> None:
    email = unique_email("new")
    await create_user(
        owner_conn, None, "owner", email=email, password=PASSWORD, must_change_password=True
    )
    tokens = await _login(client, email)
    headers = {"Authorization": f"Bearer {tokens['access_token']}"}
    blocked = await client.get("/api/v1/admin/payments", headers=headers)
    assert blocked.json()["code"] == "password_change_required"
    changed = await client.post(
        "/api/v1/auth/change-password",
        headers=headers,
        json={"current_password": PASSWORD, "new_password": "OtraClave456"},
    )
    assert changed.status_code == 204
    assert (await client.get("/api/v1/admin/payments", headers=headers)).status_code == 200


async def test_create_customer_with_portal_admin(
    client: AsyncClient, owner: dict[str, str]
) -> None:
    email = unique_email("admin")
    response = await client.post(
        "/api/v1/admin/customers",
        headers=owner,
        json={
            "tax_id_type": "ruc",
            "tax_id": random_ruc(),
            "legal_name": "  Ferretería   El Sol SAC ",
            "email": "Facturas@ElSol.pe",
            "portal_admin": {"email": email, "full_name": "Ana", "temporary_password": PASSWORD},
        },
    )
    assert response.status_code == 201, response.text
    body = response.json()
    assert body["legal_name"] == "Ferretería El Sol SAC" and body["email"] == "facturas@elsol.pe"
    users = await client.get(f"/api/v1/admin/customers/{body['id']}/users", headers=owner)
    assert users.json()["items"][0]["role"] == "customer_admin"
    login = await _login(client, email)
    assert login["status"] == 200 and login["user"]["must_change_password"] is True


async def test_invalid_ruc_and_duplicate(client: AsyncClient, owner: dict[str, str]) -> None:
    bad = await client.post(
        "/api/v1/admin/customers",
        headers=owner,
        json={"tax_id_type": "ruc", "tax_id": "20123456789", "legal_name": "X", "email": "x@x.pe"},
    )
    assert bad.status_code == 422
    ruc = random_ruc()
    body = {"tax_id_type": "ruc", "tax_id": ruc, "legal_name": "Y", "email": "y@y.pe"}
    assert (
        await client.post("/api/v1/admin/customers", headers=owner, json=body)
    ).status_code == 201
    dup = await client.post("/api/v1/admin/customers", headers=owner, json=body)
    assert dup.json()["code"] == "customer_tax_id_taken"


async def test_customer_has_a_single_portal_user(
    client: AsyncClient, owner: dict[str, str], owner_conn: asyncpg.Connection
) -> None:
    """BC-21: el owner crea el administrador solo si la empresa no tiene usuario."""
    created = await client.post(
        "/api/v1/admin/customers",
        headers=owner,
        json={
            "tax_id_type": "ruc",
            "tax_id": random_ruc(),
            "legal_name": "Sin admin SAC",
            "email": unique_email("billing"),
        },
    )
    users = f"/api/v1/admin/customers/{created.json()['id']}/users"
    assert (await client.get(users, headers=owner)).json()["total"] == 0

    def body() -> dict[str, str]:
        return {"email": unique_email("u"), "full_name": "Ana", "temporary_password": PASSWORD}

    first = await client.post(users, headers=owner, json=body())
    assert first.status_code == 201 and first.json()["role"] == "customer_admin"
    second = await client.post(users, headers=owner, json=body())
    assert second.status_code == 422 and second.json()["code"] == "BC-21"
    # Ni baja, ni edición, ni eliminación: solo se restablece la contraseña.
    user_url = f"{users}/{first.json()['id']}"
    gone = {404, 405}  # la ruta ya no existe
    assert (
        await client.patch(user_url, headers=owner, json={"is_active": False})
    ).status_code in gone
    assert (await client.delete(user_url, headers=owner)).status_code in gone
    # La base también lo garantiza.
    customer_id = uuid.UUID(created.json()["id"])
    with pytest.raises(asyncpg.UniqueViolationError):
        await create_user(owner_conn, customer_id, "customer_admin")


async def test_owner_resets_the_portal_admin_password(
    client: AsyncClient, owner: dict[str, str], owner_conn: asyncpg.Connection
) -> None:
    email = unique_email("admin")
    customer = await create_customer(owner_conn, admin_email=email, admin_password=PASSWORD)
    session = await _login(client, email)
    reset = await client.post(
        f"/api/v1/admin/customers/{customer.id}/users/{customer.admin_id}/reset-password",
        headers=owner | {"Idempotency-Key": str(uuid.uuid4())},
        json={"temporary_password": "Temporal8Kx"},
    )
    assert reset.status_code == 204, reset.text
    # Sus sesiones se cierran y debe cambiar la contraseña temporal al ingresar.
    refresh = await client.post(
        "/api/v1/auth/refresh", json={"refresh_token": session["refresh_token"]}
    )
    assert refresh.status_code == 401
    assert (await _login(client, email))["status"] == 401
    login = await _login(client, email, "Temporal8Kx")
    assert login["status"] == 200 and login["user"]["must_change_password"] is True
    # Otra empresa no comparte su usuario.
    other = await create_customer(owner_conn)
    wrong = await client.post(
        f"/api/v1/admin/customers/{other.id}/users/{customer.admin_id}/reset-password",
        headers=owner | {"Idempotency-Key": str(uuid.uuid4())},
        json={"temporary_password": "Temporal8Kx"},
    )
    assert wrong.status_code == 404


async def test_required_tax_id_and_no_customer_close(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    await client.patch(
        f"/api/v1/admin/products/{product.id}", headers=owner, json={"required_tax_id_type": "ruc"}
    )
    person = await client.post(
        "/api/v1/admin/customers",
        headers=owner,
        json={
            "tax_id_type": "dni",
            "tax_id": "87654321",
            "legal_name": "Persona",
            "email": "p@p.pe",
        },
    )
    response = await client.post(
        "/api/v1/admin/tenancies",
        headers=owner,
        json={
            "customer_id": person.json()["id"],
            "plan_id": product.plans["basic"]["id"],
        },
    )
    assert response.json()["code"] == "BC-09"
    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["basic"])
    # No hay cierre de clientes: si se va, no renueva y pierde el acceso al vencer.
    closed = await client.post(
        f"/api/v1/admin/customers/{customer.id}/close",
        headers=owner,
        json={"reason": "Dejó de operar"},
    )
    assert closed.status_code in {404, 405}
    detail = (await client.get(f"/api/v1/admin/tenancies/{tenancy['id']}", headers=owner)).json()
    assert detail["state"] == "active" and "status" not in detail and "closed_at" not in detail


async def test_last_owner_is_kept(client: AsyncClient, owner_conn: asyncpg.Connection) -> None:
    await owner_conn.execute("UPDATE iam.users SET is_active = false WHERE role = 'owner'")
    owner_id = await create_user(owner_conn, None, "owner")
    from tests.conftest import auth_headers

    headers = await auth_headers(owner_conn, owner_id, None, "owner")
    response = await client.patch(
        f"/api/v1/admin/users/{owner_id}", headers=headers, json={"is_active": False}
    )
    assert response.json()["code"] == "last_owner"


async def test_phone_must_be_peruvian_mobile(client: AsyncClient, owner: dict[str, str]) -> None:
    from tests.conftest import random_ruc

    body = {
        "tax_id_type": "ruc",
        "tax_id": random_ruc(),
        "legal_name": "Teléfonos SAC",
        "email": unique_email("tel"),
    }
    bad = await client.post(
        "/api/v1/admin/customers", headers=owner, json=body | {"phone": "12345"}
    )
    assert bad.status_code == 422
    assert "9 dígitos" in bad.json()["errors"][0]["msg"]
    ok = await client.post(
        "/api/v1/admin/customers", headers=owner, json=body | {"phone": "+51 987-654-321"}
    )
    assert ok.status_code == 201, ok.text
    assert ok.json()["phone"] == "987654321"


async def test_correct_tax_id_until_a_saas_receives_the_customer(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    """BC-01: un documento registrado por error se corrige, con motivo, mientras ningún SaaS haya
    recibido al cliente; debe cumplir el documento exigido por los SaaS que ya tiene."""
    dni = f"{uuid.uuid4().int % 10**8:08d}"
    person = await client.post(
        "/api/v1/admin/customers",
        headers=owner,
        json={
            "tax_id_type": "dni",
            "tax_id": dni,
            "legal_name": "Comercial Error",
            "email": "e@e.pe",
        },
    )
    customer_id = person.json()["id"]
    url = f"/api/v1/admin/customers/{customer_id}/tax-id"
    assert person.json()["tax_id_editable"] is True
    invalid = await client.put(
        url, headers=owner, json={"tax_id_type": "ruc", "tax_id": "20123456789", "reason": "Error"}
    )
    assert invalid.status_code == 422
    ruc = random_ruc()
    fixed = await client.put(
        url,
        headers=owner,
        json={"tax_id_type": "ruc", "tax_id": ruc, "reason": "Se registró con el DNI del gerente"},
    )
    assert fixed.status_code == 200, fixed.text
    assert fixed.json()["tax_id_type"] == "ruc" and fixed.json()["tax_id"] == ruc
    reason = await owner_conn.fetchval(
        "SELECT reason FROM audit.audit_logs WHERE action = 'customer.tax_id_corrected' "
        "AND customer_id = $1",
        uuid.UUID(customer_id),
    )
    assert reason == "Se registró con el DNI del gerente"
    # Con un SaaS que exige RUC contratado, no puede volver a DNI.
    await client.patch(
        f"/api/v1/admin/products/{product.id}", headers=owner, json={"required_tax_id_type": "ruc"}
    )
    tenancy = await create_tenancy(client, owner, uuid.UUID(customer_id), product.plans["basic"])
    back = await client.put(
        url, headers=owner, json={"tax_id_type": "dni", "tax_id": dni, "reason": "Otra prueba"}
    )
    assert back.status_code == 422 and back.json()["code"] == "BC-09"
    # Aún no lo recibe ningún SaaS: se corrige y sube la versión de la licencia.
    other = random_ruc()
    again = await client.put(
        url, headers=owner, json={"tax_id_type": "ruc", "tax_id": other, "reason": "RUC equivocado"}
    )
    assert again.status_code == 200, again.text
    version = await owner_conn.fetchval(
        "SELECT license_version FROM commerce.tenancies WHERE id = $1", uuid.UUID(tenancy["id"])
    )
    assert version == 2
    # Cuando el SaaS ya lo recibió, el documento queda fijo (API y base).
    await owner_conn.execute(
        "UPDATE commerce.tenancies SET provisioned_at = now() WHERE id = $1",
        uuid.UUID(tenancy["id"]),
    )
    detail = (await client.get(f"/api/v1/admin/customers/{customer_id}", headers=owner)).json()
    assert detail["tax_id_editable"] is False
    locked = await client.put(
        url, headers=owner, json={"tax_id_type": "ruc", "tax_id": ruc, "reason": "Tarde"}
    )
    assert locked.status_code == 409 and locked.json()["code"] == "tax_id_locked"
    with pytest.raises(asyncpg.CheckViolationError):
        await owner_conn.execute(
            "UPDATE crm.customers SET tax_id = $2 WHERE id = $1", uuid.UUID(customer_id), ruc
        )


async def test_tax_id_cannot_take_another_customers_document(
    client: AsyncClient, owner: dict[str, str], owner_conn: asyncpg.Connection
) -> None:
    first = await create_customer(owner_conn)
    second = await create_customer(owner_conn)
    taken = await owner_conn.fetchrow(
        "SELECT tax_id_type, tax_id FROM crm.customers WHERE id = $1", first.id
    )
    response = await client.put(
        f"/api/v1/admin/customers/{second.id}/tax-id",
        headers=owner,
        json={"tax_id_type": taken["tax_id_type"], "tax_id": taken["tax_id"], "reason": "Prueba"},
    )
    assert response.status_code == 409 and response.json()["code"] == "customer_tax_id_taken"
