"""Pago confirmado de una suscripción con cobro (BC-15).

El monto no se ingresa: es el `amount_due` de la suscripción (la base rechaza otro). Dos
orígenes, una sola tabla:

- `manual`: el owner declara un pago recibido por un medio externo (Yape, transferencia...).
- `gateway`: una pasarela lo confirma (`record_gateway_payment`, listo para conectar).
"""

from datetime import date
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.commerce.models import Payment, PaymentMethod, PaymentSource, Subscription
from app.commerce.schemas import PaymentDeclaration
from app.core.errors import InvalidInputError
from app.shared.clock import Clock


def _ensure_not_future(paid_on: date, clock: Clock) -> None:
    if paid_on > clock.today():
        raise InvalidInputError(
            "La fecha del pago no puede ser posterior a hoy.", code="payment_date_in_future"
        )


def _payment(subscription: Subscription, **fields: object) -> Payment:
    return Payment(
        subscription_id=subscription.id,
        customer_id=subscription.customer_id,
        amount=subscription.amount_due,
        currency=subscription.currency,
        **fields,
    )


async def _save(session: AsyncSession, payment: Payment) -> Payment:
    session.add(payment)
    await session.flush()
    await session.refresh(payment)
    return payment


async def declare_manual(
    session: AsyncSession,
    clock: Clock,
    subscription: Subscription,
    data: PaymentDeclaration,
    recorded_by: UUID,
) -> Payment:
    _ensure_not_future(data.paid_on, clock)
    payment = _payment(
        subscription,
        method=data.method,
        paid_on=data.paid_on,
        reference=data.reference,
        comment=data.comment,
        source=PaymentSource.MANUAL,
        recorded_by=recorded_by,
    )
    return await _save(session, payment)


async def record_gateway_payment(
    session: AsyncSession,
    subscription: Subscription,
    *,
    provider: str,
    reference: str,
    paid_on: date,
    method: PaymentMethod = PaymentMethod.CARD,
) -> Payment:
    """Punto de entrada para una pasarela (Culqi, Mercado Pago, Niubiz...): su webhook de pago
    confirmado aplicaría la suscripción y llamaría aquí. Aún sin pasarela conectada."""
    payment = _payment(
        subscription,
        method=method,
        paid_on=paid_on,
        reference=reference,
        source=PaymentSource.GATEWAY,
        gateway_provider=provider,
        gateway_reference=reference,
    )
    return await _save(session, payment)
