"""Acceso de un usuario del portal a su organización (RLS por cliente). El staff no tiene cliente
y nunca pasa por aquí. No hay cierre de organizaciones: el acceso a cada SaaS lo controla la
vigencia de su suscripción."""

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import set_customer
from app.core.errors import PermissionDeniedError
from app.customers.models import Customer


async def ensure_customer_access(session: AsyncSession, customer_id: UUID) -> None:
    """Fija el cliente en la transacción (RLS); rechaza si la organización no existe."""
    await set_customer(session, customer_id)
    if await session.scalar(select(Customer.id).where(Customer.id == customer_id)) is None:
        raise PermissionDeniedError("Tu organización no existe.")
