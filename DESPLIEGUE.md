# Despliegue: Vercel + Neon

Frontend y backend se despliegan como **dos proyectos de Vercel** desde este mismo repositorio. La
base de datos es PostgreSQL 16 en **Neon**. Las capturas del catálogo van a **Cloudflare R2**
(opcional: sin R2 la consola no sube capturas y la landing muestra una portada genérica).

```
Navegador ──► Vercel: frontend/ (Next.js, BFF) ──► Vercel: backend/ (FastAPI) ──► Neon (PostgreSQL)
                                                     ▲
                                  cron diario ───────┘
```

La configuración es la misma en el plan Hobby y en Pro: pasar a Pro es cambiar de plan, no
rehacer el despliegue. **Hobby no permite uso comercial**: úsalo solo como entorno de prueba
(sin dominio propio ni difusión) y pasa a Pro antes de conectar el dominio y compartir la app.

## 0. Secretos

Genera cada uno con este comando y guárdalos en un gestor de contraseñas:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

| Secreto | Dónde va |
| --- | --- |
| `JWT_SECRET_KEY` | backend |
| `BFF_SHARED_SECRET` | backend **y** frontend (el mismo valor) |
| `CRON_SECRET` | backend |
| Contraseñas de `beytcorp_app` y `beytcorp_staff` | URLs de la base del backend |

`CREDENTIALS_ENCRYPTION_KEY` (backend) es distinta, 32 bytes en base64:

```bash
python -c "import base64, os; print(base64.b64encode(os.urandom(32)).decode())"
```

## 1. Base de datos (Neon)

1. Crea el proyecto en [neon.com](https://neon.com) directamente (no con la integración de
   Vercel: esa integración agrega su propia variable `DATABASE_URL` al proyecto y choca con la de
   la API). PostgreSQL **16**, región **AWS US East (N. Virginia)**: la misma zona que las
   funciones de Vercel (`iad1`).
2. En el **SQL Editor** de Neon (con el rol dueño, `neondb_owner`), crea los roles de la API:

   ```sql
   CREATE ROLE beytcorp_app LOGIN PASSWORD '<contraseña app>' NOBYPASSRLS;
   CREATE ROLE beytcorp_staff LOGIN PASSWORD '<contraseña staff>' BYPASSRLS;
   GRANT CONNECT ON DATABASE neondb TO beytcorp_app, beytcorp_staff;
   ```

   Si Neon rechaza `BYPASSRLS`, crea `beytcorp_staff` desde la consola (**Roles → New role**: esos
   roles traen BYPASSRLS) y ejecuta solo las otras dos líneas. Comprueba el resultado:

   ```sql
   SELECT rolname, rolbypassrls FROM pg_roles WHERE rolname LIKE 'beytcorp_%';
   -- beytcorp_app: false · beytcorp_staff: true
   ```

3. Arma las tres URLs con el **host directo** (el que no lleva `-pooler`) y termínalas en
   `?ssl=require`. No uses `sslmode=require&channel_binding=require` (lo que muestra Neon): el
   driver de la API (asyncpg) no acepta esos parámetros.

   ```
   postgresql+asyncpg://<rol>:<contraseña>@ep-xxxx.us-east-1.aws.neon.tech/neondb?ssl=require
   ```

4. Desde tu máquina, aplica las migraciones y crea el primer owner:

   ```bash
   cd backend
   MIGRATIONS_DATABASE_URL='postgresql+asyncpg://neondb_owner:...@ep-xxxx.../neondb?ssl=require' \
     poetry run alembic upgrade head

   DATABASE_URL='postgresql+asyncpg://beytcorp_app:...@ep-xxxx.../neondb?ssl=require' \
   STAFF_DATABASE_URL='postgresql+asyncpg://beytcorp_staff:...@ep-xxxx.../neondb?ssl=require' \
     poetry run python -m app.seeds.owner --email <tu correo> --name "<tu nombre>"
   ```

   El seed pide la contraseña por consola; al ingresar la primera vez se pide cambiarla. Opcional:
   `poetry run python -m app.seeds.catalog` (con las mismas dos URLs) carga SaaS de ejemplo.

## 2. Backend en Vercel

1. **Add New → Project**, importa el repositorio y en **Root Directory** elige `backend`. Vercel
   detecta FastAPI (`[tool.vercel]` en `pyproject.toml` apunta a `app.main:app`).
2. **Environment Variables** (Production):

   | Variable | Valor |
   | --- | --- |
   | `ENVIRONMENT` | `production` |
   | `LOG_JSON` | `true` |
   | `DATABASE_URL` | URL de `beytcorp_app` (paso 1.3) |
   | `STAFF_DATABASE_URL` | URL de `beytcorp_staff` (paso 1.3) |
   | `DB_NULL_POOL` | `true` |
   | `JWT_SECRET_KEY` | secreto |
   | `CREDENTIALS_ENCRYPTION_KEY` | clave en base64 |
   | `BFF_SHARED_SECRET` | secreto compartido |
   | `CRON_SECRET` | secreto |
   | `IMAGES_PUBLIC_URL`, `R2_*` | opcional, las cinco juntas (ver `backend/README.md`) |

   El resto tiene valores por defecto correctos (ver `backend/.env.example`). `TRUSTED_PROXIES` no
   se configura en Vercel.
3. **Deploy**. Comprueba con la URL de producción del proyecto (`https://<backend>.vercel.app`):
   - `/health` → `{"status":"ok","environment":"production",...}`
   - `/health/ready` → `ok` (la API llega a Neon).

   Si el despliegue falla al iniciar, el log de la función dice qué variable falta o es inválida
   (la configuración se valida al arrancar).
4. **Cron**: en **Settings → Cron Jobs** aparece `/api/v1/internal/jobs/daily` (definido en
   `backend/vercel.json`). Corre una vez al día a las `05:00 UTC`; en Hobby, en algún momento entre
   las 00:00 y las 00:59 de Lima. Con **Run** se ejecuta a mano para probarlo.

## 3. Frontend en Vercel

1. Otro proyecto: importa el mismo repositorio con **Root Directory** `frontend`.
2. **Environment Variables**:

   | Variable | Valor |
   | --- | --- |
   | `NEXT_PUBLIC_CONTACT_EMAIL` | correo de contacto real |
   | `NEXT_PUBLIC_WHATSAPP_NUMBER` | número real, solo dígitos (`519…`) |
   | `CENTRAL_API_URL` | `https://<backend>.vercel.app` (dominio de **producción** del backend, no el de un preview) |
   | `BFF_SHARED_SECRET` | el mismo valor que en el backend |
   | `CENTRAL_IMAGES_URL` | opcional: el mismo valor que `IMAGES_PUBLIC_URL` del backend |

   Si falta una obligatoria o una URL no es `https://`, el build falla con la lista de lo que falta.
3. **Deploy** y prueba en `https://<frontend>.vercel.app`.

## 4. Prueba final

- Landing, `/saas` y el detalle de cada SaaS (portada genérica si no hay capturas).
- `/ingresar` con el owner, cambio de contraseña obligatorio y la consola `/admin`.
- Crear un cliente y su tenencia; ingresar al portal con ese cliente.
- Subir una captura: sin R2 debe mostrar «La subida de imágenes no está configurada…».

## Cada nueva versión

1. Si hay migraciones nuevas, aplícalas **antes** de desplegar (paso 1.4, solo `alembic upgrade
   head`).
2. Push a `main`: Vercel despliega los dos proyectos. Si la API cambió, regenera antes los tipos del
   frontend (`README.md` → «Si cambia la API»).

## Pasar a Pro y dominio propio

1. En Vercel, cambia el equipo al plan Pro. Nada más cambia.
2. Agrega el dominio en el proyecto del frontend (**Settings → Domains**). El sitio usa
   `https://beytcorp.com` para URLs canónicas, sitemap y redes (`frontend/src/lib/constants.ts`).
3. Opcional: un subdominio para el backend (p. ej. `api.beytcorp.com`) y actualizar
   `CENTRAL_API_URL` en el frontend.
