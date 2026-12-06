# Beytcorp

Monorepo de Beytcorp: sitio web (landing), consola del owner, portal de clientes y la central SaaS
que gestiona clientes, catálogo, planes, suscripciones y pagos de los SaaS de Beytcorp.

| Carpeta | Qué es | Stack | Detalle |
| --- | --- | --- | --- |
| [`backend/`](backend/README.md) | Central SaaS (API) | Python 3.12 · FastAPI · PostgreSQL 16 · Celery + Redis | `backend/README.md` |
| [`frontend/`](frontend/README.md) | Landing, consola `/admin` y portal `/portal` | Next.js · TypeScript · Tailwind | `frontend/README.md` |
| `.claude/docs/` | Arquitectura, reglas de negocio y contrato con los SaaS | Markdown | `central-saas.md`, `contracts/integration.md` |
| `.claude/db/` | Esquema base de la base de datos (migración 0001) | SQL | `schema.sql` |

Cada SaaS (por ejemplo, Ferrexie) vive en su propio repositorio y se conecta a la central solo
por su API, con su API key (`.claude/docs/contracts/integration.md`).

## Desarrollo local

Requisitos: Docker, Python 3.12 con Poetry y Node.js 20+.

```bash
# Backend: base de datos y Redis en Docker; la API en local (http://localhost:8001)
cd backend
cp .env.example .env              # completa JWT_SECRET_KEY y CREDENTIALS_ENCRYPTION_KEY
docker compose up -d
poetry install
poetry run alembic upgrade head
poetry run uvicorn app.main:app --reload --port 8001

# Frontend (http://localhost:3001; usa CENTRAL_API_URL=http://localhost:8001)
cd frontend
cp .env.example .env.local
npm install
npm run dev -- -p 3001
```

Si cambia la API, se regeneran los tipos del frontend:

```bash
cd backend && poetry run python scripts/export_openapi.py ../frontend/openapi.json
cd ../frontend && npm run api:types
```

## Calidad

```bash
cd backend && poetry run ruff check . && poetry run mypy app && poetry run pytest   # pytest usa Docker
cd frontend && npm run lint && npm run typecheck && npm run test
```

## Despliegue

Backend y frontend se despliegan por separado desde este mismo repositorio:

- **Frontend** (Vercel): Root Directory `frontend/`, con las variables de
  `frontend/.env.example`. En Vercel son obligatorias: si falta alguna, el build falla.
- **Backend**: la API (`uvicorn app.main:app --no-proxy-headers`) y el worker de Celery con las
  variables de `backend/.env.example`, más PostgreSQL 16 y Redis. Antes de cada versión:
  `poetry run alembic upgrade head`. Las capturas del catálogo se guardan en un bucket de
  Cloudflare R2 (opcional: sin él no se suben capturas y la landing usa una portada genérica; ver
  `backend/README.md`).
- **Ambos**: `BFF_SHARED_SECRET` con el mismo valor (la IP real del navegador para el bloqueo de
  login y la auditoría), y `CENTRAL_IMAGES_URL` del frontend igual a `IMAGES_PUBLIC_URL` del
  backend.

Los secretos nunca se versionan: solo los `.env.example`; los valores reales se cargan en cada
proveedor.

## Flujo de trabajo

- `main` es la rama oficial: lo que está listo para desplegar.
- Cada cambio va en una rama (`feat/…`, `fix/…`, `docs/…`) y entra a `main` por pull request.
- Mensajes de commit con prefijo: `feat:`, `fix:`, `refactor:`, `docs:`, `chore:`, `test:`.
- Cada versión desplegada se etiqueta (`v1.0.0`, `v1.1.0`, …).
