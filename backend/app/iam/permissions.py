"""Matriz de permisos por rol y módulo. Única copia en código: los endpoints la exigen con
`require_permission` y la web la recibe en `/auth/me` para armar el menú.

Niveles: `view` (V), `edit` (C: crear y editar; incluye ver) y `approve` (A: validar pagos).
El staff tiene un único rol, `owner`, con acceso a todo el backoffice.
Fuente: tabla de actores de `.claude/docs/central-saas.md`.
"""

from enum import StrEnum

from pydantic import BaseModel

from app.iam.models import UserRole


class Module(StrEnum):
    # Staff (backoffice)
    DASHBOARD = "dashboard"
    STAFF_USERS = "staff_users"
    CATALOG = "catalog"  # SaaS y contenido público
    PLANS = "plans"
    INTEGRATIONS = "integrations"  # credenciales y eventos de los SaaS
    CUSTOMERS = "customers"  # organizaciones y sus usuarios del portal
    SUBSCRIPTIONS = "subscriptions"  # tenencias y suscripciones
    PAYMENTS = "payments"  # pagos confirmados
    AUDIT = "audit"
    # Portal
    PORTAL_ACCOUNT = "portal_account"  # datos de la organización
    PORTAL_SUBSCRIPTIONS = "portal_subscriptions"  # suscripciones y consumo (solo lectura)
    PORTAL_PAYMENTS = "portal_payments"  # pagos de la organización


class Access(StrEnum):
    VIEW = "view"
    EDIT = "edit"
    APPROVE = "approve"


class Grant(BaseModel):
    view: bool = False
    edit: bool = False
    approve: bool = False

    def allows(self, access: Access) -> bool:
        return bool(getattr(self, access.value))


V = Grant(view=True)
C = Grant(view=True, edit=True)
CA = Grant(view=True, edit=True, approve=True)

_O = UserRole.OWNER
_CA = UserRole.CUSTOMER_ADMIN

MATRIX: dict[Module, dict[UserRole, Grant]] = {
    Module.DASHBOARD: {_O: V},
    Module.STAFF_USERS: {_O: C},
    Module.CATALOG: {_O: C},
    Module.PLANS: {_O: C},
    Module.INTEGRATIONS: {_O: C},
    Module.CUSTOMERS: {_O: C},
    Module.SUBSCRIPTIONS: {_O: C},
    Module.PAYMENTS: {_O: C},
    Module.AUDIT: {_O: V},
    Module.PORTAL_ACCOUNT: {_CA: C},
    Module.PORTAL_SUBSCRIPTIONS: {_CA: V},
    Module.PORTAL_PAYMENTS: {_CA: V},
}


def grants_for(role: UserRole) -> dict[Module, Grant]:
    """Permisos del rol; solo los módulos a los que tiene algún acceso."""
    return {module: by_role[role] for module, by_role in MATRIX.items() if role in by_role}


def can(role: UserRole, module: Module, access: Access) -> bool:
    grant = MATRIX[module].get(role)
    return grant is not None and grant.allows(access)
