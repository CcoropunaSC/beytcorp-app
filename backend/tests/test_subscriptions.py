"""Tenencias y suscripciones (BC-09 a BC-15, BC-17, BC-19)."""

import uuid
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal

import asyncpg
import pytest
from httpx import AsyncClient

from app.commerce.billing import period_end, upgrade_amounts
from app.commerce.models import BillingCycle
from app.shared.clock import FixedClock, get_clock
from tests.conftest import ProductFixture, create_customer, create_tenancy, payment

TENANCIES = "/api/v1/admin/tenancies"


async def _license_version(conn: asyncpg.Connection, tenancy_id: str) -> int:
    """BC-17: cada cambio de la licencia sube su versión (el SaaS la consulta)."""
    version: int = await conn.fetchval(
        "SELECT license_version FROM commerce.tenancies WHERE id = $1", uuid.UUID(tenancy_id)
    )
    return version


async def test_create_paid_tenancy_provisions_saas(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["pro"])
    today = get_clock().today()
    assert tenancy["state"] == "active"
    sub = tenancy["subscription"]
    assert sub["ends_on"] == period_end(today, BillingCycle.MONTHLY).isoformat()
    assert sub["payment"]["amount"] == "200.00" and sub["payment"]["source"] == "manual"
    # La licencia nace en la versión 1; el SaaS aún no la consultó.
    assert tenancy["license_version"] == 1 and tenancy["provisioned_at"] is None
    # El acceso incluye los 3 días de gracia (política §4.3); el periodo sigue terminando igual.
    ends = datetime.fromisoformat(sub["ends_on"]).date()
    assert tenancy["access_until"] == (ends + timedelta(days=3)).isoformat()


async def test_trial_tenancy(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["basic"], cycle=None)
    assert tenancy["state"] == "trial"
    assert tenancy["subscription"]["amount_due"] == "0.00"
    # Un plan sin días de prueba no admite alta sin ciclo.
    other = await create_customer(owner_conn)
    response = await client.post(
        TENANCIES,
        headers=owner,
        json={
            "customer_id": str(other.id),
            "plan_id": product.plans["pro"]["id"],
        },
    )
    assert response.json()["code"] == "plan_without_trial"


async def test_upgrade_from_trial_starts_today_and_never_grants_another_trial(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    """BC-14: en prueba se sube a un plan superior pagado desde hoy (ciclo y precio completos);
    la prueba termina hoy. Aunque el plan superior tenga días de prueba, no abre otra."""
    plus = await client.post(
        "/api/v1/admin/plans",
        headers=owner,
        json={
            "product_id": str(product.id),
            "code": f"plus_{uuid.uuid4().hex[:6]}",
            "rank": 25,
            "name": "Plus",
            "trial_days": 7,
            "prices": [{"billing_cycle": "monthly", "price": "300.00"}],
        },
    )
    assert plus.status_code == 201, plus.text
    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["basic"], cycle=None)
    url = f"{TENANCIES}/{tenancy['id']}/subscriptions"
    today = get_clock().today()
    body = {"plan_id": plus.json()["id"], "payment": payment()}
    no_cycle = await client.post(f"{url}/change", headers=owner, json=body)
    assert no_cycle.status_code == 422 and no_cycle.json()["code"] == "cycle_required"
    same = await client.post(
        f"{url}/change",
        headers=owner,
        json={**body, "plan_id": product.plans["basic"]["id"], "billing_cycle": "monthly"},
    )
    assert same.json()["code"] == "same_plan"
    preview = await client.get(
        f"{url}/preview",
        headers=owner,
        params={"operation": "upgrade", "plan_id": plus.json()["id"], "billing_cycle": "monthly"},
    )
    assert preview.status_code == 200, preview.text
    assert preview.json()["starts_on"] == today.isoformat()
    assert preview.json()["amount_due"] == "300.00" and preview.json()["credit_applied"] == "0.00"
    changed = await client.post(
        f"{url}/change", headers=owner, json={**body, "billing_cycle": "monthly"}
    )
    assert changed.status_code == 200, changed.text
    sub = changed.json()["subscription"]
    assert changed.json()["state"] == "active" and sub["is_trial"] is False
    assert sub["starts_on"] == today.isoformat()
    assert sub["ends_on"] == period_end(today, BillingCycle.MONTHLY).isoformat()
    assert sub["change_type"] == "upgrade" and sub["payment"]["amount"] == "300.00"
    history = (await client.get(url, headers=owner)).json()
    assert [h["status"] for h in history] == ["active", "replaced"]
    assert history[1]["is_trial"] is True
    # La base garantiza una sola prueba por tenencia, aunque se anule.
    trial_id = uuid.UUID(history[1]["id"])
    with pytest.raises(asyncpg.UniqueViolationError):
        await owner_conn.execute(
            """INSERT INTO commerce.subscriptions (tenancy_id, customer_id, product_id, plan_id,
                   status, change_type, starts_on, ends_on, currency, price, amount_due, is_trial)
               SELECT tenancy_id, customer_id, product_id, $2, 'scheduled', 'renewal',
                   ends_on + 40, ends_on + 47, currency, 0, 0, TRUE
               FROM commerce.subscriptions WHERE id = $1""",
            trial_id,
            uuid.UUID(plus.json()["id"]),
        )


async def test_period_starts_on_the_day_of_subscription(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    """BC-22: sin fecha de inicio elegible (ni pasada ni futura); el periodo empieza hoy."""
    customer = await create_customer(owner_conn)
    body = {
        "customer_id": str(customer.id),
        "plan_id": product.plans["basic"]["id"],
        "billing_cycle": "monthly",
        "payment": payment(),
    }
    today = get_clock().today()
    for chosen in (today - timedelta(days=30), today + timedelta(days=6)):
        rejected = await client.post(
            TENANCIES, headers=owner, json=body | {"starts_on": chosen.isoformat()}
        )
        assert rejected.status_code == 422
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["basic"])
    subscription = tenancy["subscription"]
    assert subscription["starts_on"] == today.isoformat()
    assert subscription["ends_on"] == period_end(today, BillingCycle.MONTHLY).isoformat()
    assert subscription["status"] == "active"


async def test_one_tenancy_per_customer_and_product(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    customer = await create_customer(owner_conn)
    await create_tenancy(client, owner, customer.id, product.plans["basic"])
    response = await client.post(
        TENANCIES,
        headers=owner,
        json={
            "customer_id": str(customer.id),
            "plan_id": product.plans["pro"]["id"],
            "billing_cycle": "monthly",
            "payment": payment(),
        },
    )
    assert response.status_code == 409
    assert response.json()["code"] == "tenancy_exists"


async def test_upgrade_keeps_the_original_end_and_charges_the_difference(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    customer = await create_customer(owner_conn)
    today = get_clock().today()
    start = today - timedelta(days=10)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["basic"])
    # Simula que el periodo empezó hace 10 días (el alta siempre empieza hoy, BC-22).
    await owner_conn.execute(
        "UPDATE commerce.subscriptions SET starts_on = $2, ends_on = $3 WHERE tenancy_id = $1",
        uuid.UUID(tenancy["id"]),
        start,
        period_end(start, BillingCycle.MONTHLY),
    )
    url = f"{TENANCIES}/{tenancy['id']}/subscriptions"
    preview = await client.get(
        f"{url}/preview",
        headers=owner,
        params={"operation": "upgrade", "plan_id": product.plans["pro"]["id"]},
    )
    assert preview.status_code == 200, preview.text
    ends = period_end(start, BillingCycle.MONTHLY)
    value, credit = upgrade_amounts(
        current_price=Decimal("100.00"),
        current_starts_on=start,
        ends_on=ends,
        new_cycle_price=Decimal("200.00"),
        months=1,
        today=today,
    )
    body = preview.json()
    assert body["change_type"] == "upgrade" and body["ends_on"] == ends.isoformat()
    assert Decimal(body["price"]) == value and Decimal(body["credit_applied"]) == credit
    response = await client.post(
        f"{url}/change",
        headers=owner,
        json={"plan_id": product.plans["pro"]["id"], "payment": payment()},
    )
    assert response.status_code == 200, response.text
    sub = response.json()["subscription"]
    assert sub["plan_code"] == "pro" and sub["starts_on"] == today.isoformat()
    assert sub["ends_on"] == ends.isoformat()  # conserva el vencimiento original
    assert Decimal(sub["amount_due"]) == value - credit
    history = (await client.get(url, headers=owner)).json()
    assert [h["status"] for h in history][:2] == ["active", "replaced"]
    assert await _license_version(owner_conn, tenancy["id"]) == 2


async def test_upgrade_keeps_cycle_and_downgrade_applies_at_renewal(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["pro"])
    url = f"{TENANCIES}/{tenancy['id']}/subscriptions"
    response = await client.post(
        f"{url}/change",
        headers=owner,
        json={
            "plan_id": product.plans["enterprise"]["id"],
            "billing_cycle": "annual",
            "payment": payment(),
        },
    )
    assert response.json()["code"] == "upgrade_keeps_cycle"
    # Cada acción en su dirección: subir no baja, renovar no cambia de plan.
    down = await client.post(
        f"{url}/change",
        headers=owner,
        json={"plan_id": product.plans["basic"]["id"], "payment": payment()},
    )
    assert down.status_code == 409 and down.json()["code"] == "not_an_upgrade"
    renew_other = await client.post(
        f"{url}/renew",
        headers=owner,
        json={"plan_id": product.plans["basic"]["id"], "payment": payment()},
    )
    assert renew_other.status_code == 409 and renew_other.json()["code"] == "renew_keeps_plan"
    up_as_down = await client.post(
        f"{url}/downgrade",
        headers=owner,
        json={"plan_id": product.plans["enterprise"]["id"], "payment": payment()},
    )
    assert up_as_down.json()["code"] == "not_a_downgrade"
    # La bajada se aplica en la renovación (política §4.2), con el ciclo elegido.
    renewed = await client.post(
        f"{url}/downgrade",
        headers=owner,
        json={
            "plan_id": product.plans["basic"]["id"],
            "billing_cycle": "annual",
            "payment": payment(),
        },
    )
    assert renewed.status_code == 200, renewed.text
    body = renewed.json()
    assert body["scheduled"]["change_type"] == "downgrade"
    assert body["subscription"]["plan_code"] == "pro"
    scheduled = body["scheduled"]
    assert scheduled["plan_code"] == "basic" and scheduled["billing_cycle"] == "annual"
    assert scheduled["amount_due"] == "1000.00"  # precio vigente del plan menor, sin crédito
    ends = datetime.fromisoformat(body["subscription"]["ends_on"]).date()
    assert scheduled["starts_on"] == (ends + timedelta(days=1)).isoformat()
    # La licencia encadena el periodo programado, con su gracia.
    last = datetime.fromisoformat(scheduled["ends_on"]).date()
    assert body["access_until"] == (last + timedelta(days=3)).isoformat()
    # Con un periodo programado (pagado) no se cambia de plan: no se cancela ni se reemplaza.
    upgrade = await client.post(
        f"{url}/change",
        headers=owner,
        json={"plan_id": product.plans["enterprise"]["id"], "payment": payment()},
    )
    assert upgrade.status_code == 409 and upgrade.json()["code"] == "already_scheduled"
    history = (await client.get(url, headers=owner)).json()
    assert [h["status"] for h in history] == ["scheduled", "active"]  # nada se cancela


async def test_renew_and_void_the_scheduled_renewal(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["basic"])
    url = f"{TENANCIES}/{tenancy['id']}/subscriptions"
    renewed = await client.post(
        f"{url}/renew", headers=owner, json={"billing_cycle": "annual", "payment": payment()}
    )
    assert renewed.status_code == 200 and renewed.json()["scheduled"]["billing_cycle"] == "annual"
    again = await client.post(f"{url}/renew", headers=owner, json={"payment": payment()})
    assert again.json()["code"] == "already_scheduled"
    # La renovación programada es el último periodo y no se consumió: se anula con su pago y el
    # periodo vigente sigue igual (BC-23).
    voided = await client.post(
        f"{url}/void-last", headers=owner, json={"reason": "Renovación duplicada"}
    )
    assert voided.status_code == 200, voided.text
    assert voided.json()["scheduled"] is None and voided.json()["state"] == "active"
    history = (await client.get(url, headers=owner)).json()
    assert [h["status"] for h in history] == ["voided", "active"]
    assert history[0]["cancel_reason"] == "Renovación duplicada"
    assert [h["voidable"] for h in history] == [False, True]


async def test_payment_date_cannot_be_future(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["basic"])
    future = (get_clock().today() + timedelta(days=1)).isoformat()
    response = await client.post(
        f"{TENANCIES}/{tenancy['id']}/subscriptions/renew",
        headers=owner,
        json={"payment": payment(paid_on=future)},
    )
    assert response.json()["code"] == "payment_date_in_future"


async def test_void_the_last_period_keeps_it_as_voided(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    """BC-23: el periodo registrado por error queda "Anulado" con fecha y motivo; su pago se
    conserva marcado y no cuenta como cobrado. Luego se registra el correcto."""
    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["basic"])
    url = f"{TENANCIES}/{tenancy['id']}"
    gone = await client.post(f"{url}/close", headers=owner, json={"reason": "x"})
    assert gone.status_code in {404, 405}
    board = (await client.get("/api/v1/admin/dashboard", headers=owner)).json()
    before = sum(
        (Decimal(m["amount"]) for m in board["collected_this_month"] if m["currency"] == "PEN"),
        Decimal(0),
    )
    voided = await client.post(
        f"{url}/subscriptions/void-last", headers=owner, json={"reason": "Plan equivocado"}
    )
    assert voided.status_code == 200, voided.text
    assert voided.json()["state"] == "none" and voided.json()["subscription"] is None
    history = (await client.get(f"{url}/subscriptions", headers=owner)).json()
    assert len(history) == 1 and history[0]["status"] == "voided"
    assert history[0]["cancel_reason"] == "Plan equivocado" and history[0]["ended_at"]
    assert history[0]["payment"]["reference"] == "OP-1"  # el pago no se borra

    async def collected() -> Decimal:
        board = (await client.get("/api/v1/admin/dashboard", headers=owner)).json()
        money = board["collected_this_month"]
        return sum((Decimal(m["amount"]) for m in money if m["currency"] == "PEN"), Decimal(0))

    pays = await client.get(
        "/api/v1/admin/payments", headers=owner, params={"customer_id": str(customer.id)}
    )
    item = pays.json()["items"][0]
    assert item["voided"] is True and item["void_reason"] == "Plan equivocado"
    assert await collected() == before - Decimal(item["amount"])  # ya no cuenta como cobrado
    assert await _license_version(owner_conn, tenancy["id"]) > 1
    # El portal no ve la anulación: ni el periodo ni su pago (solo el owner).
    portal = f"/api/v1/portal/tenancies/{tenancy['id']}/subscriptions"
    assert (await client.get(portal, headers=customer.admin)).json() == []
    portal_pays = await client.get("/api/v1/portal/payments", headers=customer.admin)
    assert portal_pays.status_code == 200 and portal_pays.json()["items"] == []
    logged = await owner_conn.fetchval(
        "SELECT reason FROM audit.audit_logs WHERE action = 'subscription.voided' "
        "AND customer_id = $1",
        customer.id,
    )
    assert logged == "Plan equivocado"
    # No se anula dos veces ni el anulado cuenta como anterior: se registra el correcto.
    twice = await client.post(
        f"{url}/subscriptions/void-last", headers=owner, json={"reason": "Otra vez"}
    )
    assert twice.json()["code"] == "period_not_voidable"
    again = await client.post(
        f"{url}/subscriptions/renew",
        headers=owner,
        json={
            "plan_id": product.plans["pro"]["id"],
            "billing_cycle": "monthly",
            "payment": payment(),
        },
    )
    assert again.status_code == 200, again.text
    assert again.json()["subscription"]["change_type"] == "new"


async def test_void_only_within_three_days_of_registration(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    """BC-23: el último periodo se anula solo hasta 3 días después de registrarlo, aunque siga
    vigente (un anual no se anula al día 350)."""
    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["basic"])
    tid = uuid.UUID(tenancy["id"])
    url = f"{TENANCIES}/{tenancy['id']}/subscriptions"
    # Registrado hace 3 días: aún se anula (último día del plazo).
    await owner_conn.execute(
        "UPDATE commerce.subscriptions SET created_at = now() - interval '3 days' "
        "WHERE tenancy_id = $1",
        tid,
    )
    row = (await client.get(url, headers=owner)).json()[0]
    assert row["voidable"] is True and row["voidable_until"] == get_clock().today().isoformat()
    # Registrado hace 4 días: ya no, aunque siga vigente.
    await owner_conn.execute(
        "UPDATE commerce.subscriptions SET created_at = now() - interval '4 days' "
        "WHERE tenancy_id = $1",
        tid,
    )
    late = await client.post(f"{url}/void-last", headers=owner, json={"reason": "Error"})
    assert late.status_code == 409 and late.json()["code"] == "period_not_voidable"
    assert "3 días" in late.json()["detail"]
    assert (await client.get(url, headers=owner)).json()[0]["voidable"] is False
    # El pago sigue siendo append-only: nunca se borra.
    with pytest.raises(asyncpg.InsufficientPrivilegeError):
        await owner_conn.execute(
            "DELETE FROM commerce.payments WHERE subscription_id IN "
            "(SELECT id FROM commerce.subscriptions WHERE tenancy_id = $1)",
            tid,
        )


async def test_voiding_a_renewal_made_in_grace_returns_to_grace(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    """Al anular una renovación registrada en la gracia, el periodo anterior vuelve a regir con
    la gracia que le quedaba (no pasa a «Sin acceso»)."""
    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["basic"])
    ends = get_clock().today() - timedelta(days=2)
    await _expire_on(owner_conn, tenancy["id"], ends)
    url = f"{TENANCIES}/{tenancy['id']}"
    renewed = await client.post(
        f"{url}/subscriptions/renew", headers=owner, json={"payment": payment()}
    )
    assert renewed.status_code == 200 and renewed.json()["state"] == "active"
    voided = await client.post(
        f"{url}/subscriptions/void-last", headers=owner, json={"reason": "Pago no confirmado"}
    )
    assert voided.status_code == 200, voided.text
    assert voided.json()["state"] == "grace"
    assert voided.json()["access_until"] == (ends + timedelta(days=3)).isoformat()
    history = (await client.get(f"{url}/subscriptions", headers=owner)).json()
    assert [h["status"] for h in history] == ["voided", "active"]


async def test_voiding_an_upgrade_restores_the_previous_period(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["basic"])
    url = f"{TENANCIES}/{tenancy['id']}/subscriptions"
    upgraded = await client.post(
        f"{url}/change",
        headers=owner,
        json={"plan_id": product.plans["pro"]["id"], "payment": payment()},
    )
    assert upgraded.status_code == 200, upgraded.text
    # El periodo anterior ya no es el último: solo se anula el upgrade.
    history = (await client.get(url, headers=owner)).json()
    assert [h["voidable"] for h in history] == [True, False]
    voided = await client.post(f"{url}/void-last", headers=owner, json={"reason": "Error"})
    assert voided.status_code == 200, voided.text
    body = voided.json()
    assert body["state"] == "active" and body["subscription"]["plan_code"] == "basic"
    assert body["subscription"]["ended_at"] is None


async def test_daily_rollover_activates_and_expires(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    from app.commerce.subscription_service import roll_subscriptions
    from app.core.database import get_staff_sessionmaker

    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["pro"])
    down = await client.post(
        f"{TENANCIES}/{tenancy['id']}/subscriptions/downgrade",
        headers=owner,
        json={"plan_id": product.plans["basic"]["id"], "payment": payment()},
    )
    assert down.status_code == 200, down.text
    ends = datetime.fromisoformat(tenancy["subscription"]["ends_on"]).date()
    clock = FixedClock(
        datetime.combine(ends + timedelta(days=1), datetime.min.time(), UTC) + timedelta(hours=12)
    )
    async with get_staff_sessionmaker()() as session, session.begin():
        result = await roll_subscriptions(session, clock)
    assert result.activated >= 1
    detail = (await client.get(f"{TENANCIES}/{tenancy['id']}", headers=owner)).json()
    history = (await client.get(f"{TENANCIES}/{tenancy['id']}/subscriptions", headers=owner)).json()
    assert history[0]["plan_code"] == "basic" and history[0]["status"] == "active"
    assert detail["license_version"] >= 3
    async with get_staff_sessionmaker()() as session, session.begin():
        again = await roll_subscriptions(session, clock)
    assert again.activated == 0  # idempotente para esta tenencia


def _clock_on(day: date) -> FixedClock:
    return FixedClock(datetime.combine(day, datetime.min.time(), UTC) + timedelta(hours=17))


async def _expire_on(owner_conn: asyncpg.Connection, tenancy_id: str, ends: date) -> None:
    """Simula que el periodo vigente terminó el día `ends` (empezó un mes antes)."""
    await owner_conn.execute(
        "UPDATE commerce.subscriptions SET starts_on = $2, ends_on = $3 "
        "WHERE tenancy_id = $1 AND status = 'active'",
        uuid.UUID(tenancy_id),
        ends - timedelta(days=30),
        ends,
    )


async def test_grace_keeps_access_three_days_and_renewal_counts_from_the_original_end(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    """Política §4.3: 3 días de acceso tras el vencimiento; renovar en gracia no regala días."""
    from app.commerce.subscription_service import roll_subscriptions
    from app.core.database import get_staff_sessionmaker

    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["basic"])
    today = get_clock().today()
    ends = today - timedelta(days=2)
    await _expire_on(owner_conn, tenancy["id"], ends)
    url = f"{TENANCIES}/{tenancy['id']}"
    detail = (await client.get(url, headers=owner)).json()
    assert detail["state"] == "grace"
    assert detail["access_until"] == (ends + timedelta(days=3)).isoformat()
    # El proceso diario no la vence durante la gracia.
    async with get_staff_sessionmaker()() as session, session.begin():
        await roll_subscriptions(session, get_clock())
    assert (await client.get(url, headers=owner)).json()["state"] == "grace"
    # En gracia, subir de plan es renovar con el plan superior (política §3.3, §4.1): cuenta
    # desde el vencimiento original y se activa ya, sin prorrateo.
    preview = await client.get(
        f"{url}/subscriptions/preview",
        headers=owner,
        params={"operation": "upgrade", "plan_id": product.plans["pro"]["id"]},
    )
    assert preview.status_code == 200, preview.text
    assert preview.json()["starts_on"] == (ends + timedelta(days=1)).isoformat()
    assert preview.json()["amount_due"] == "200.00" and preview.json()["credit_applied"] == "0.00"
    renewed = await client.post(
        f"{url}/subscriptions/renew", headers=owner, json={"payment": payment()}
    )
    assert renewed.status_code == 200, renewed.text
    sub = renewed.json()["subscription"]
    assert sub["starts_on"] == (ends + timedelta(days=1)).isoformat()  # desde el vencimiento
    assert sub["status"] == "active" and renewed.json()["state"] == "active"
    history = (await client.get(f"{url}/subscriptions", headers=owner)).json()
    assert [h["status"] for h in history] == ["active", "expired"]


async def test_after_grace_access_is_suspended_and_renewal_starts_today(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    from app.commerce.subscription_service import roll_subscriptions
    from app.core.database import get_staff_sessionmaker

    customer = await create_customer(owner_conn)
    tenancy = await create_tenancy(client, owner, customer.id, product.plans["basic"])
    today = get_clock().today()
    await _expire_on(owner_conn, tenancy["id"], today - timedelta(days=4))
    url = f"{TENANCIES}/{tenancy['id']}"
    detail = (await client.get(url, headers=owner)).json()
    assert detail["state"] == "none" and detail["access_until"] is None
    async with get_staff_sessionmaker()() as session, session.begin():
        result = await roll_subscriptions(session, get_clock())
    assert result.expired >= 1
    renewed = await client.post(
        f"{url}/subscriptions/renew", headers=owner, json={"payment": payment()}
    )
    assert renewed.json()["subscription"]["starts_on"] == today.isoformat()
