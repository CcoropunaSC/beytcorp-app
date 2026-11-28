#!/usr/bin/env bash
# Crea los roles de la API al inicializar el contenedor de PostgreSQL (solo la primera vez).
# - POSTGRES_USER: dueño de los objetos; solo aplica migraciones.
# - APP_DB_ROLE: portal, catálogo público y autenticación. Sin BYPASSRLS: RLS por cliente.
# - STAFF_DB_ROLE: backoffice, integración y procesos. BYPASSRLS; cada cambio se audita.
set -euo pipefail

: "${APP_DB_ROLE:?Falta APP_DB_ROLE}"
: "${APP_DB_PASSWORD:?Falta APP_DB_PASSWORD}"
: "${STAFF_DB_ROLE:?Falta STAFF_DB_ROLE}"
: "${STAFF_DB_PASSWORD:?Falta STAFF_DB_PASSWORD}"

psql -v ON_ERROR_STOP=1 \
     --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
     -v role="$APP_DB_ROLE" -v password="$APP_DB_PASSWORD" \
     -v staff_role="$STAFF_DB_ROLE" -v staff_password="$STAFF_DB_PASSWORD" <<'SQL'
SELECT format('CREATE ROLE %I LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS',
              :'role', :'password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'role') \gexec
SELECT format('CREATE ROLE %I LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE BYPASSRLS',
              :'staff_role', :'staff_password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'staff_role') \gexec
SELECT format('GRANT CONNECT ON DATABASE %I TO %I, %I',
              current_database(), :'role', :'staff_role') \gexec
SQL
