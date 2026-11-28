# Beytcorp Central API

Central SaaS de Beytcorp: clientes (empresas), catálogo de SaaS, planes y precios, suscripciones y vigencias, pagos, portal de clientes y una API de licencias que cada SaaS consulta con su API key.

- Arquitectura y reglas de negocio: `../.claude/docs/central-saas.md`
- Contrato con los SaaS (licencia y API): `../.claude/docs/contracts/integration.md`
- Esquema base: `../.claude/db/schema.sql` (la migración `0001` verifica su SHA-256)

## Stack

FastAPI · Pydantic v2 · SQLAlchemy 2 async (asyncpg) · Alembic · PostgreSQL 16 con RLS · Celery + Redis · Argon2id + JWT con refresh rotativo.

## Módulos (`app/`)

| Módulo | Responsabilidad |
| --- | --- |
| `iam` | Usuarios del staff (rol único `owner`) y del portal (customer_admin, customer_member), sesiones, permisos |
| `customers` | Clientes y sus usuarios del portal |
| `catalog` | Productos SaaS, contenido público e imágenes |
| `commerce` | Planes, precios por ciclo, tenencias, suscripciones, pedidos, pagos, panel |
| `integration` | API key por SaaS, licencias y API de consulta para los SaaS |
| `portal` | API del portal de clientes (RLS por cliente) |
| `audit` | Bitácora append-only con datos sensibles redactados |

Dos roles de base de datos: `beytcorp_app` (sin BYPASSRLS: portal, catálogo público, auth) y `beytcorp_staff` (BYPASSRLS: backoffice, integración y procesos; cada cambio se audita).

## Puesta en marcha (desarrollo)

```bash
cp .env.example .env            # completa JWT_SECRET_KEY y CREDENTIALS_ENCRYPTION_KEY
docker compose up -d            # PostgreSQL :5433 y Redis :6380 (proyecto "beytcorp-central")
poetry install
poetry run alembic upgrade head
poetry run python -m app.seeds.owner --email owner@beytcorp.com --name "Owner"
poetry run python -m app.seeds.catalog   # opcional: Ferrexie y SaaS de ejemplo con planes
poetry run uvicorn app.main:app --reload --port 8001
poetry run celery -A app.worker worker --beat --loglevel=INFO
```

Documentación interactiva: `http://localhost:8001/api/v1/docs` (no se publica en production).

El frontend (`../frontend`) consume la API desde su servidor con `CENTRAL_API_URL=http://localhost:8001`. Tras cambiar la API, regenera sus tipos:

```bash
poetry run python scripts/export_openapi.py ../frontend/openapi.json
cd ../frontend && npm run api:types
```

## Conectar un SaaS (p. ej. Ferrexie)

La central no se conecta a ningún SaaS: cada SaaS consulta su licencia (`../.claude/docs/contracts/integration.md`).

1. En el backoffice: **Catálogo → producto → Integración**: genera la API key (se muestra una sola vez).
2. En el SaaS configura `BEYTCORP_CENTRAL_URL` y `BEYTCORP_API_KEY`.
3. Al contratar una empresa, copia el id de la tenencia (tenant id) y regístrala en la consola del SaaS: el SaaS trae de la central los datos de la empresa y su licencia.

Después, el SaaS actualiza la licencia al iniciar sesión un usuario de la empresa y con **Sincronizar ahora**. Los límites de cada plan los define cada SaaS según el código del plan.

## Procesos (Celery)

- Diario 00:10 (Lima): activa suscripciones programadas y marca las vencidas (BC-19). A mano: `poetry run python -m app.jobs daily`.

## Pagos

Hoy los pagos son manuales y los declara el owner:

- En un pedido del portal que espera pago: **Registrar pago y aplicar** (`POST /admin/orders/{id}/payment`).
- Al crear una tenencia, cambiar de plan o renovar desde la consola: el formulario pide el pago recibido.
- Si el cliente reporta su pago desde el portal, el owner lo aprueba o rechaza.

El monto siempre lo fija la central (el cotizado). `commerce.payments.record_gateway_payment` queda como punto de entrada para una pasarela de pago en línea.

## Imágenes del catálogo

Las capturas se suben desde la consola (`POST /admin/products/{id}/images`). Pillow verifica el formato por el contenido (JPG, PNG o WEBP), reduce a 2400 px, quita metadatos y la guarda con una clave derivada de su contenido. En desarrollo se guardan en `IMAGE_STORAGE_DIR` y la API las sirve en `/media`; en producción, en un bucket público de R2 (`IMAGE_STORAGE=r2`). El frontend necesita `CENTRAL_IMAGES_URL` con el mismo valor que `IMAGES_PUBLIC_URL`.

## Pruebas

```bash
poetry run pytest          # usa testcontainers (Docker); TESTCONTAINERS_RYUK_DISABLED=true ya viene en conftest
poetry run ruff check . && poetry run mypy app
```
