"""La base como última línea de defensa: triggers, CHECK y permisos de los roles."""

import uuid

import asyncpg
import pytest
from httpx import AsyncClient

from tests.conftest import APP_PASSWORD, APP_ROLE, ProductFixture, create_customer, create_tenancy


async def test_payments_are_append_only(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["basic"])
    payment_id = uuid.UUID(tenancy["subscription"]["payment"]["id"])
    with pytest.raises(asyncpg.InsufficientPrivilegeError):
        await owner_conn.execute(
            "UPDATE commerce.payments SET amount = 1 WHERE id = $1", payment_id
        )
    with pytest.raises(asyncpg.InsufficientPrivilegeError):
        await owner_conn.execute("DELETE FROM commerce.payments WHERE id = $1", payment_id)


async def test_paid_subscription_requires_matching_payment(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["basic"])
    sub = await owner_conn.fetchrow(
        "SELECT * FROM commerce.subscriptions WHERE tenancy_id = $1", uuid.UUID(tenancy["id"])
    )
    async with owner_conn.transaction():
        await owner_conn.execute(
            "UPDATE commerce.subscriptions SET status = 'expired', ended_at = now() WHERE id = $1",
            sub["id"],
        )
    with pytest.raises(asyncpg.CheckViolationError, match="requires a payment"):
        async with owner_conn.transaction():
            await owner_conn.execute(
                """INSERT INTO commerce.subscriptions (tenancy_id, customer_id, product_id, plan_id,
                       plan_price_id, status, starts_on, ends_on, currency, price, amount_due)
                   VALUES ($1, $2, $3, $4, $5, 'active', current_date, current_date + 30,
                           'PEN', 100, 100)""",
                sub["tenancy_id"],
                sub["customer_id"],
                sub["product_id"],
                sub["plan_id"],
                sub["plan_price_id"],
            )


async def test_app_role_cannot_write_subscriptions_or_bypass_rls(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
    database: object,
) -> None:
    customer = await create_customer(owner_conn)
    await create_tenancy(client, owner, customer.id, product.plans["basic"])
    dsn = database.owner_dsn.replace("beytcorp_owner:owner_test_pw", f"{APP_ROLE}:{APP_PASSWORD}")  # type: ignore[attr-defined]
    conn = await asyncpg.connect(dsn)
    try:
        # Sin cliente fijado, RLS no devuelve filas de ninguna organización.
        assert await conn.fetchval("SELECT count(*) FROM commerce.tenancies") == 0
        with pytest.raises(asyncpg.InsufficientPrivilegeError):
            await conn.execute("UPDATE commerce.subscriptions SET price = 0")
        with pytest.raises(asyncpg.InsufficientPrivilegeError):
            await conn.execute("DELETE FROM audit.audit_logs")
    finally:
        await conn.close()


async def test_audit_log_is_written_without_secrets(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["basic"])
    logs = await client.get(
        "/api/v1/admin/audit/logs", headers=owner, params={"entity_id": tenancy["id"]}
    )
    assert logs.json()["items"][0]["action"] == "tenancy.created"
    raw = await owner_conn.fetchval(
        "SELECT string_agg(after_data::text, '') FROM audit.audit_logs WHERE entity_id = $1",
        uuid.UUID(tenancy["id"]),
    )
    assert "Clave" not in raw and "password" not in raw


async def test_screenshots_only_accept_https(
    owner_conn: asyncpg.Connection, product: ProductFixture
) -> None:
    insert = (
        "INSERT INTO catalog.product_screenshots (product_id, image_url, alt) "
        "VALUES ($1, $2, 'Captura')"
    )
    await owner_conn.execute(insert, product.id, "https://images.test/catalog/a.jpg")
    for url in ("/images/saas/ejemplo/screenshot-01.webp", "http://localhost:8001/media/a.jpg"):
        with pytest.raises(asyncpg.CheckViolationError, match="product_screenshots_url_chk"):
            await owner_conn.execute(insert, product.id, url)
