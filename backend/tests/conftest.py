"""Infraestructura de pruebas contra PostgreSQL 16 real (testcontainers).

- El contenedor arranca una vez por sesión; las migraciones se aplican con el rol dueño.
- La API se conecta con `beytcorp_app` (sin BYPASSRLS) y `beytcorp_staff` (BYPASSRLS), igual
  que en producción: las pruebas ejercen RLS y permisos de verdad.
- Los datos de preparación se insertan con el superusuario (`owner_conn`), que salta RLS.

No importes `app.main` al inicio de un módulo de pruebas: la configuración se lee del entorno que
fija el fixture `database`.
"""

import base64
import os
import secrets
import uuid
from collections.abc import AsyncIterator, Iterator
from dataclasses import dataclass
from pathlib import Path
from typing import TYPE_CHECKING, Any

# Ryuk (limpieza automática de contenedores) no expone su puerto en algunos entornos (WSL).
os.environ.setdefault("TESTCONTAINERS_RYUK_DISABLED", "true")

import asyncpg
import pytest
from alembic import command
from alembic.config import Config
from httpx import ASGITransport, AsyncClient
from testcontainers.community.postgres import PostgresContainer

if TYPE_CHECKING:
    from fastapi import FastAPI

BACKEND_DIR = Path(__file__).resolve().parents[1]
OWNER_USER, OWNER_PASSWORD = "beytcorp_owner", "owner_test_pw"
APP_ROLE, APP_PASSWORD = "beytcorp_app", "app_test_pw"
STAFF_ROLE, STAFF_PASSWORD = "beytcorp_staff", "staff_test_pw"
DB_NAME = "beytcorp"
TEST_ENCRYPTION_KEY = base64.b64encode(bytes(range(32))).decode()
PASSWORD = "ClaveSegura123"
IMAGES_URL = "https://images.test"
CRON_SECRET = "cron-secret-for-tests"


class MemoryImageStorage:
    """Sustituto de R2 en las pruebas: guarda los objetos en memoria por clave."""

    def __init__(self) -> None:
        self.objects: dict[str, tuple[bytes, str]] = {}

    async def put(self, key: str, data: bytes, content_type: str, sha256: str) -> None:
        self.objects.setdefault(key, (data, content_type))


@dataclass(frozen=True)
class DatabaseUrls:
    owner_dsn: str


def ruc_with_check_digit(base10: str) -> str:
    weights = (5, 4, 3, 2, 7, 6, 5, 4, 3, 2)
    digit = 11 - sum(int(d) * w for d, w in zip(base10, weights, strict=True)) % 11
    return base10 + str({10: 0, 11: 1}.get(digit, digit))


def random_ruc() -> str:
    return ruc_with_check_digit(f"20{uuid.uuid4().int % 10**8:08d}")


def unique_email(prefix: str = "user") -> str:
    return f"{prefix}-{uuid.uuid4().hex[:10]}@prueba.pe"


@pytest.fixture(scope="session")
def database() -> Iterator[DatabaseUrls]:
    with PostgresContainer(
        "postgres:16-alpine", username=OWNER_USER, password=OWNER_PASSWORD, dbname=DB_NAME
    ) as pg:
        host, port = pg.get_container_host_ip(), pg.get_exposed_port(5432)
        for role_sql in (
            f"CREATE ROLE {APP_ROLE} LOGIN PASSWORD '{APP_PASSWORD}' NOBYPASSRLS",
            f"CREATE ROLE {STAFF_ROLE} LOGIN PASSWORD '{STAFF_PASSWORD}' BYPASSRLS",
        ):
            pg.exec(
                ["psql", "-U", OWNER_USER, "-d", DB_NAME, "-v", "ON_ERROR_STOP=1", "-c", role_sql]
            )
        base = f"{host}:{port}/{DB_NAME}"
        os.environ.update(
            {
                "ENVIRONMENT": "test",
                "LOG_JSON": "false",
                "LOG_LEVEL": "WARNING",
                "DATABASE_URL": f"postgresql+asyncpg://{APP_ROLE}:{APP_PASSWORD}@{base}",
                "STAFF_DATABASE_URL": f"postgresql+asyncpg://{STAFF_ROLE}:{STAFF_PASSWORD}@{base}",
                "MIGRATIONS_DATABASE_URL": f"postgresql+asyncpg://{OWNER_USER}:{OWNER_PASSWORD}@{base}",
                "APP_DB_ROLE": APP_ROLE,
                "STAFF_DB_ROLE": STAFF_ROLE,
                "JWT_SECRET_KEY": "test-secret-key-with-at-least-32-characters",
                "CRON_SECRET": CRON_SECRET,
                "CREDENTIALS_ENCRYPTION_KEY": TEST_ENCRYPTION_KEY,
                "CREDENTIALS_ENCRYPTION_KEY_VERSION": "1",
                "CREDENTIALS_ENCRYPTION_PREVIOUS_KEYS": "",
                # R2 de mentira: las pruebas sustituyen el almacenamiento por `MemoryImageStorage`.
                "IMAGES_PUBLIC_URL": IMAGES_URL,
                "R2_ACCOUNT_ID": "test-account",
                "R2_IMAGES_BUCKET": "test-bucket",
                "R2_ACCESS_KEY_ID": "test-key",
                "R2_SECRET_ACCESS_KEY": "test-secret",
            }
        )
        from app.catalog.image_storage import get_image_storage
        from app.core.config import get_settings
        from app.core.crypto import get_cipher
        from app.core.database import (
            get_engine,
            get_sessionmaker,
            get_staff_engine,
            get_staff_sessionmaker,
        )

        for cached in (
            get_settings,
            get_image_storage,
            get_cipher,
            get_engine,
            get_sessionmaker,
            get_staff_engine,
            get_staff_sessionmaker,
        ):
            cached.cache_clear()
        command.upgrade(Config(str(BACKEND_DIR / "alembic.ini")), "head")
        yield DatabaseUrls(owner_dsn=f"postgresql://{OWNER_USER}:{OWNER_PASSWORD}@{base}")


@pytest.fixture
async def owner_conn(database: DatabaseUrls) -> AsyncIterator[asyncpg.Connection]:
    """Conexión superusuario para preparar datos (salta RLS y triggers de rol)."""
    conn = await asyncpg.connect(database.owner_dsn)
    try:
        yield conn
    finally:
        await conn.close()


async def make_client(app: object) -> AsyncClient:
    """Cada cliente usa su propia IP para que el bloqueo por IP no acumule fallos ajenos."""
    ip = f"10.{secrets.randbelow(256)}.{secrets.randbelow(256)}.{secrets.randbelow(254) + 1}"
    transport = ASGITransport(app=app, client=(ip, 50000))  # type: ignore[arg-type]
    return AsyncClient(transport=transport, base_url="http://test")


@pytest.fixture(scope="session")
def image_storage() -> MemoryImageStorage:
    return MemoryImageStorage()


@pytest.fixture(scope="session")
def api(database: DatabaseUrls, image_storage: MemoryImageStorage) -> "FastAPI":
    from app.catalog.image_storage import get_image_storage
    from app.main import create_app

    app = create_app()
    app.dependency_overrides[get_image_storage] = lambda: image_storage
    return app


@pytest.fixture
async def client(api: "FastAPI") -> AsyncIterator[AsyncClient]:
    async with await make_client(api) as http:
        yield http


async def create_user(
    conn: asyncpg.Connection,
    customer_id: uuid.UUID | None,
    role: str,
    *,
    email: str | None = None,
    password: str | None = None,
    must_change_password: bool = False,
    is_active: bool = True,
) -> uuid.UUID:
    from app.core.security import hash_password

    password_hash = await hash_password(password) if password else "not-a-real-hash"
    user_id: uuid.UUID = await conn.fetchval(
        """INSERT INTO iam.users (customer_id, email, password_hash, full_name, role, is_active,
                                 must_change_password, password_changed_at)
           VALUES ($1, $2, $3, 'Usuario de prueba', $4, $5, $6,
                   CASE WHEN $6 THEN NULL ELSE now() END) RETURNING id""",
        customer_id,
        email or unique_email(role),
        password_hash,
        role,
        is_active,
        must_change_password,
    )
    return user_id


async def auth_headers(
    conn: asyncpg.Connection, user_id: uuid.UUID, customer_id: uuid.UUID | None, role: str
) -> dict[str, str]:
    """Crea una sesión vigente en la base y devuelve el encabezado con su token de acceso."""
    from app.core.security import create_access_token

    session_id: uuid.UUID = await conn.fetchval(
        """INSERT INTO iam.user_sessions
               (user_id, customer_id, refresh_token_hash, expires_at, absolute_expires_at)
           VALUES ($1, $2, $3, now() + interval '1 day', now() + interval '2 days')
           RETURNING id""",
        user_id,
        customer_id,
        uuid.uuid4().hex + uuid.uuid4().hex,
    )
    return {
        "Authorization": f"Bearer {create_access_token(user_id, customer_id, role, session_id)}"
    }


async def staff_headers(conn: asyncpg.Connection, role: str = "owner") -> dict[str, str]:
    return await auth_headers(conn, await create_user(conn, None, role), None, role)


@pytest.fixture
async def owner(owner_conn: asyncpg.Connection) -> dict[str, str]:
    return await staff_headers(owner_conn, "owner")


@dataclass(frozen=True)
class CustomerFixture:
    id: uuid.UUID
    admin_id: uuid.UUID
    admin: dict[str, str]  # encabezados del customer_admin


async def create_customer(
    conn: asyncpg.Connection,
    *,
    admin_email: str | None = None,
    admin_password: str | None = None,
) -> CustomerFixture:
    """Empresa con su único usuario del portal (BC-21)."""
    customer_id: uuid.UUID = await conn.fetchval(
        """INSERT INTO crm.customers (tax_id_type, tax_id, legal_name, email)
           VALUES ('ruc', $1, $2, $3) RETURNING id""",
        random_ruc(),
        f"Empresa {uuid.uuid4().hex[:6]} SAC",
        unique_email("billing"),
    )
    admin_id = await create_user(
        conn, customer_id, "customer_admin", email=admin_email, password=admin_password
    )
    return CustomerFixture(
        id=customer_id,
        admin_id=admin_id,
        admin=await auth_headers(conn, admin_id, customer_id, "customer_admin"),
    )


@pytest.fixture
async def customer_a(owner_conn: asyncpg.Connection) -> CustomerFixture:
    return await create_customer(owner_conn)


@pytest.fixture
async def customer_b(owner_conn: asyncpg.Connection) -> CustomerFixture:
    return await create_customer(owner_conn)


@dataclass(frozen=True)
class ProductFixture:
    id: uuid.UUID
    code: str
    plans: dict[str, dict[str, Any]]  # código del plan → respuesta de la API


# (código, rank, prueba, precio mensual, precio anual)
TIERS = [
    ("basic", 10, 14, "100.00", "1000.00"),
    ("pro", 20, 0, "200.00", "2000.00"),
    ("enterprise", 30, 0, "400.00", "4000.00"),
]


async def create_product(client: AsyncClient, owner: dict[str, str]) -> ProductFixture:
    """SaaS publicado con tres planes que respetan el orden comercial."""
    code = f"saas-{uuid.uuid4().hex[:8]}"
    response = await client.post(
        "/api/v1/admin/products", headers=owner, json={"code": code, "name": f"SaaS {code}"}
    )
    assert response.status_code == 201, response.text
    product_id = response.json()["id"]
    plans = {}
    for plan_code, rank, trial, monthly, annual in TIERS:
        r = await client.post(
            "/api/v1/admin/plans",
            headers=owner,
            json={
                "product_id": product_id,
                "code": plan_code,
                "rank": rank,
                "name": plan_code.title(),
                "trial_days": trial,
                "prices": [
                    {"billing_cycle": "monthly", "price": monthly},
                    {"billing_cycle": "annual", "price": annual},
                ],
            },
        )
        assert r.status_code == 201, r.text
        plans[plan_code] = r.json()
    r = await client.patch(
        f"/api/v1/admin/products/{product_id}", headers=owner, json={"status": "published"}
    )
    assert r.status_code == 200, r.text
    return ProductFixture(uuid.UUID(product_id), code, plans)


@pytest.fixture
async def product(client: AsyncClient, owner: dict[str, str]) -> ProductFixture:
    return await create_product(client, owner)


def payment(**overrides: Any) -> dict[str, Any]:
    from app.shared.clock import get_clock

    return {
        "method": "yape",
        "paid_on": get_clock().today().isoformat(),
        "reference": "OP-1",
    } | overrides


async def create_tenancy(
    client: AsyncClient,
    owner: dict[str, str],
    customer_id: uuid.UUID,
    plan: dict[str, Any],
    *,
    cycle: str | None = "monthly",
) -> dict[str, Any]:
    body: dict[str, Any] = {"customer_id": str(customer_id), "plan_id": plan["id"]}
    if cycle is not None:
        body |= {"billing_cycle": cycle, "payment": payment()}
    response = await client.post("/api/v1/admin/tenancies", headers=owner, json=body)
    assert response.status_code == 201, response.text
    return dict(response.json())
