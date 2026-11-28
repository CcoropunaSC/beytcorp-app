"""Permisos de los roles de la API (mínimo privilegio).

Revision ID: 0002
Revises: 0001
Create Date: 2026-11-14

Los roles se crean fuera de las migraciones (tienen contraseña); ver docker/postgres/init.

- `beytcorp_app` (portal, catálogo público y autenticación; sin BYPASSRLS):
  - `ref`, catálogo y planes: solo lectura.
  - Clientes: lee y edita los datos de contacto de su organización (RLS).
  - Tenencias, suscripciones, pagos y consumo: solo lectura (RLS).
  - Pedidos y pagos reportados: lee, crea y edita los suyos (RLS).
  - Usuarios, sesiones, intentos e idempotencia: lo que necesita la autenticación.
  - Auditoría: solo INSERT y SELECT (BC-20).
- `beytcorp_staff` (backoffice, integración y procesos; BYPASSRLS): todo salvo editar o borrar
  lo append-only (auditoría y pagos) y borrar usuarios y clientes.
"""

from collections.abc import Sequence

from alembic import op
from sqlalchemy import text

from app.core.config import MigrationSettings

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

SCHEMAS = "ref, iam, crm, catalog, commerce, integration, audit"
BUSINESS_SCHEMAS = "iam, crm, catalog, commerce, integration, audit"


def _check_role(role: str, *, bypass: bool) -> None:
    found = (
        op.get_bind()
        .execute(
            text("SELECT rolbypassrls FROM pg_roles WHERE rolname = :r AND NOT rolsuper"),
            {"r": role},
        )
        .scalar()
    )
    if found is None or bool(found) != bypass:
        raise RuntimeError(
            f"El rol '{role}' no existe o su BYPASSRLS no es {bypass}. Créalo con "
            "docker/postgres/init/01-roles.sh antes de migrar."
        )


def _app_grants(role: str) -> list[str]:
    return [
        f"GRANT USAGE ON SCHEMA {SCHEMAS} TO {role}",
        f"GRANT SELECT ON ALL TABLES IN SCHEMA ref, catalog TO {role}",
        f"GRANT SELECT ON commerce.plans, commerce.plan_prices, commerce.plan_entitlements TO {role}",
        f"GRANT SELECT, UPDATE ON crm.customers TO {role}",
        f"GRANT SELECT ON commerce.tenancies, commerce.subscriptions, commerce.payments, "
        f"integration.usage_reports TO {role}",
        f"GRANT SELECT, INSERT, UPDATE ON commerce.orders, commerce.payment_reports TO {role}",
        f"GRANT USAGE ON SEQUENCE commerce.order_number_seq TO {role}",
        f"GRANT SELECT, INSERT, UPDATE ON iam.users, iam.user_sessions, iam.idempotency_keys "
        f"TO {role}",
        f"GRANT SELECT, INSERT ON iam.login_attempts, audit.audit_logs TO {role}",
        f"GRANT USAGE ON ALL SEQUENCES IN SCHEMA iam, audit TO {role}",
    ]


def _staff_grants(role: str) -> list[str]:
    return [
        f"GRANT USAGE ON SCHEMA {SCHEMAS} TO {role}",
        f"GRANT SELECT ON ALL TABLES IN SCHEMA ref TO {role}",
        f"GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA {BUSINESS_SCHEMAS} TO {role}",
        f"GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA {BUSINESS_SCHEMAS} TO {role}",
        f"REVOKE UPDATE, DELETE ON audit.audit_logs, commerce.payments FROM {role}",
        f"REVOKE DELETE ON iam.users, crm.customers, commerce.tenancies, commerce.subscriptions "
        f"FROM {role}",
        # Tablas de migraciones futuras: el staff las usa; el portal recibe permisos explícitos.
        f"ALTER DEFAULT PRIVILEGES IN SCHEMA {BUSINESS_SCHEMAS} "
        f"GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO {role}",
        f"ALTER DEFAULT PRIVILEGES IN SCHEMA {BUSINESS_SCHEMAS} "
        f"GRANT USAGE, SELECT ON SEQUENCES TO {role}",
    ]


def upgrade() -> None:
    settings = MigrationSettings()
    _check_role(settings.APP_DB_ROLE, bypass=False)
    _check_role(settings.STAFF_DB_ROLE, bypass=True)
    for statement in _app_grants(settings.APP_DB_ROLE) + _staff_grants(settings.STAFF_DB_ROLE):
        op.execute(statement)


def downgrade() -> None:
    settings = MigrationSettings()
    for role in (settings.APP_DB_ROLE, settings.STAFF_DB_ROLE):
        op.execute(
            f"ALTER DEFAULT PRIVILEGES IN SCHEMA {BUSINESS_SCHEMAS} REVOKE ALL ON TABLES FROM {role}"
        )
        op.execute(
            f"ALTER DEFAULT PRIVILEGES IN SCHEMA {BUSINESS_SCHEMAS} "
            f"REVOKE ALL ON SEQUENCES FROM {role}"
        )
        op.execute(f"REVOKE ALL ON ALL SEQUENCES IN SCHEMA {SCHEMAS} FROM {role}")
        op.execute(f"REVOKE ALL ON ALL TABLES IN SCHEMA {SCHEMAS} FROM {role}")
        op.execute(f"REVOKE USAGE ON SCHEMA {SCHEMAS} FROM {role}")
