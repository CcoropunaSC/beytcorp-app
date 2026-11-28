"""Armado de respuestas del módulo comercial a partir de filas ya cargadas."""

from app.commerce.models import CYCLE_ORDER, Payment, Plan, PlanPrice, Subscription
from app.commerce.schemas import (
    PaymentResponse,
    PlanPriceResponse,
    PlanResponse,
    SubscriptionResponse,
)


def plan_response(plan: Plan, tenancy_count: int) -> PlanResponse:
    prices = sorted(plan.prices, key=lambda p: CYCLE_ORDER.index(p.billing_cycle))
    return PlanResponse(
        id=plan.id,
        product_id=plan.product_id,
        code=plan.code,
        rank=plan.rank,
        name=plan.name,
        description=plan.description,
        currency=plan.currency,
        trial_days=plan.trial_days,
        is_active=plan.is_active,
        is_public=plan.is_public,
        is_featured=plan.is_featured,
        prices=[PlanPriceResponse.model_validate(p) for p in prices],
        tenancy_count=tenancy_count,
        created_at=plan.created_at,
        updated_at=plan.updated_at,
    )


def subscription_response(
    subscription: Subscription, price: PlanPrice | None, plan: Plan, payment: Payment | None
) -> SubscriptionResponse:
    return SubscriptionResponse(
        id=subscription.id,
        plan_id=plan.id,
        plan_code=plan.code,
        plan_name=plan.name,
        billing_cycle=price.billing_cycle if price else None,
        is_trial=subscription.is_trial,
        status=subscription.status,
        change_type=subscription.change_type,
        starts_on=subscription.starts_on,
        ends_on=subscription.ends_on,
        currency=subscription.currency,
        price=subscription.price,
        credit_applied=subscription.credit_applied,
        amount_due=subscription.amount_due,
        previous_subscription_id=subscription.previous_subscription_id,
        ended_at=subscription.ended_at,
        cancel_reason=subscription.cancel_reason,
        payment=PaymentResponse.model_validate(payment) if payment else None,
    )
