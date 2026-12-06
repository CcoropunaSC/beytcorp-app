# Beytcorp Central API

Central SaaS de Beytcorp: clientes (empresas), catálogo de SaaS, planes y precios, suscripciones y vigencias, pagos, portal de clientes y una API de licencias que cada SaaS consulta con su API key.

- Arquitectura y reglas de negocio: `../.claude/docs/central-saas.md`
- Contrato con los SaaS (licencia y API): `../.claude/docs/contracts/integration.md`
- Esquema base: `../.claude/db/schema.sql` (la migración `0001` verifica su SHA-256)

## Stack

FastAPI · Pydantic v2 · SQLAlchemy 2 async (asyncpg) · Alembic · PostgreSQL 16 con RLS · Argon2id + JWT con refresh rotativo.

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
docker compose up -d            # PostgreSQL :5433 (proyecto "beytcorp-central")
poetry install
poetry run alembic upgrade head
poetry run python -m app.seeds.owner --email owner@beytcorp.com --name "Owner"
poetry run python -m app.seeds.catalog   # opcional: Ferrexie y SaaS de ejemplo con planes
poetry run uvicorn app.main:app --reload --port 8001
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

## Procesos programados

- Diario (vigencias, BC-19): activa suscripciones programadas y marca las vencidas. Es idempotente.
  - En Vercel lo ejecuta su cron (`vercel.json`) llamando a `GET /api/v1/internal/jobs/daily` con `Authorization: Bearer <CRON_SECRET>`, una vez al día entre las 00:00 y las 00:59 de Lima (en Hobby la hora es aproximada).
  - A mano o en desarrollo: `poetry run python -m app.jobs daily`.

## Pagos

Hoy los pagos son manuales y los declara el owner:

- En un pedido del portal que espera pago: **Registrar pago y aplicar** (`POST /admin/orders/{id}/payment`).
- Al crear una tenencia, cambiar de plan o renovar desde la consola: el formulario pide el pago recibido.
- Si el cliente reporta su pago desde el portal, el owner lo aprueba o rechaza.

El monto siempre lo fija la central (el cotizado). `commerce.payments.record_gateway_payment` queda como punto de entrada para una pasarela de pago en línea.

## Imágenes del catálogo

Las capturas se suben desde la consola (`POST /admin/products/{id}/images`). Pillow verifica el formato por el contenido (JPG, PNG o WEBP), reduce a 2400 px, quita metadatos y la guarda con una clave derivada de su contenido en un bucket público de Cloudflare R2, servido por su dominio con caché inmutable. No hay almacenamiento en disco: en la mayoría de proveedores el disco se borra en cada despliegue.

Configuración (`R2_*` e `IMAGES_PUBLIC_URL`, todas juntas; a medias la API no arranca): opcional, también en producción. Sin ella la subida responde 503 y el resto funciona; la landing muestra una portada genérica (`frontend/public/images/saas/generic-cover.webp`) a los SaaS sin capturas. El frontend necesita `CENTRAL_IMAGES_URL` con el mismo valor que `IMAGES_PUBLIC_URL`.

Para crear el bucket: en Cloudflare, **R2 → Create bucket**; en **Settings → Public access** conecta un dominio propio (p. ej. `images.beytcorp.com`; la URL `r2.dev` solo sirve para pruebas, Cloudflare la limita); en **Manage R2 API Tokens** crea un token con *Object Read & Write* solo sobre ese bucket (da `R2_ACCESS_KEY_ID` y `R2_SECRET_ACCESS_KEY`). `R2_ACCOUNT_ID` es el id de la cuenta.

La subida acepta hasta 4 MB (`IMAGE_MAX_UPLOAD_BYTES`): Vercel rechaza cuerpos de más de 4,5 MB, y la consola reduce en el navegador las imágenes más grandes antes de enviarlas.

## IP real del cliente

La API ve la IP del servidor de Next.js, no la del navegador. Para que el bloqueo por IP del login y la auditoría usen la IP real, el frontend envía la IP del navegador en `X-Client-IP` junto con `BFF_SHARED_SECRET` (el mismo valor en ambos lados; obligatorio en producción). Detalle en `app/core/proxy.py`. Fuera de Vercel, la API debe ejecutarse sin su propia corrección de encabezados: `uvicorn app.main:app --no-proxy-headers`.

## Pruebas

```bash
poetry run pytest          # usa testcontainers (Docker); TESTCONTAINERS_RYUK_DISABLED=true ya viene en conftest
poetry run ruff check . && poetry run mypy app
```

## Despliegue

En Vercel (función de Python, `vercel.json` y `[tool.vercel]` en `pyproject.toml`) con PostgreSQL en Neon: ver [`../DESPLIEGUE.md`](../DESPLIEGUE.md). En Vercel no hay pool de conexiones (`DB_NULL_POOL=true`) ni procesos permanentes: el proceso diario lo dispara el cron.
