"""Licencia de una tenencia: lo que cada SaaS consulta para crear el tenant y decidir el acceso
(`contracts/integration.md`, BC-17).

La central no envía nada a los SaaS. Cada cambio que afecta la licencia sube su versión
(`bump_license`); el SaaS la trae con su API key al iniciar sesión un usuario, con
«Sincronizar ahora» o al dar de alta la empresa. Los límites de cada plan los define cada SaaS
según `plan_code`.
"""

from datetime import date, datetime
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from app.commerce import repository
from app.commerce.access import access_until
from app.commerce.models import Plan, PlanPrice, Subscription, SubscriptionStatus, Tenancy
from app.customers.models import Customer


async def bump_license(session: AsyncSession, tenancy: Tenancy) -> None:
    """BC-17: la licencia cambió. Sube la versión (y `updated_at`, que usa `updated_since`)."""
    tenancy.license_version += 1
    await session.flush()


def _tenant(tenancy: Tenancy, customer: Customer) -> dict[str, Any]:
    return {
        "id": str(tenancy.id),
        "tax_id_type": customer.tax_id_type.value,
        "tax_id": customer.tax_id,
        "legal_name": customer.legal_name,
        "trade_name": customer.trade_name,
    }


def _subscription(
    subscription: Subscription, price: PlanPrice | None, plan: Plan
) -> dict[str, Any]:
    return {
        "plan_code": plan.code,
        "plan_name": plan.name,
        "is_trial": subscription.is_trial,
        "billing_cycle": price.billing_cycle.value if price else None,
        "starts_on": subscription.starts_on.isoformat(),
        "ends_on": subscription.ends_on.isoformat(),
    }


async def build_license(
    session: AsyncSession, tenancy: Tenancy, today: date, now: datetime
) -> dict[str, Any]:
    """Licencia vigente de la tenencia, con la versión que tiene ahora."""
    customer = await session.get(Customer, tenancy.customer_id)
    assert customer is not None  # noqa: S101 - FK
    active = await repository.get_subscription(session, tenancy.id, SubscriptionStatus.ACTIVE)
    scheduled = await repository.get_subscription(session, tenancy.id, SubscriptionStatus.SCHEDULED)
    until = access_until(active[0] if active else None, scheduled[0] if scheduled else None, today)
    return {
        "tenant_id": str(tenancy.id),
        "version": tenancy.license_version,
        "issued_at": now.isoformat(),
        "tenant": _tenant(tenancy, customer),
        "access_until": until.isoformat() if until else None,
        "subscription": _subscription(active[0], active[1], active[2]) if active else None,
        "scheduled": (
            {
                "plan_code": scheduled[2].code,
                "plan_name": scheduled[2].name,
                "starts_on": scheduled[0].starts_on.isoformat(),
            }
            if scheduled
            else None
        ),
    }
