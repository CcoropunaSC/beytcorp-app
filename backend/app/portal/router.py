"""Portal de clientes (`/portal/*`).

Todo corre con la sesión del rol `beytcorp_app` y `app.customer_id` fijado: RLS hace que una
organización nunca lea ni escriba datos de otra (una tenencia ajena responde 404).
"""

from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.commerce import repository as commerce_repository
from app.commerce import subscription_service, tenancy_service
from app.commerce.router import PAYMENT_SORT, list_payment_items
from app.commerce.schemas import (
    PaymentListItem,
    SubscriptionResponse,
    TenancyResponse,
)
from app.customers import service as customer_service
from app.customers.schemas import CustomerContactUpdate, CustomerResponse
from app.iam.dependencies import (
    Principal,
    get_portal_session,
    require_permission,
)
from app.iam.permissions import Access, Module
from app.shared.clock import Clock, get_clock
from app.shared.pagination import OffsetPage, PageQuery, page_query

router = APIRouter(prefix="/portal", tags=["portal"])

PortalSession = Annotated[AsyncSession, Depends(get_portal_session)]
Clk = Annotated[Clock, Depends(get_clock)]
AccountViewer = Annotated[
    Principal, Depends(require_permission(Module.PORTAL_ACCOUNT, Access.VIEW))
]
AccountEditor = Annotated[
    Principal, Depends(require_permission(Module.PORTAL_ACCOUNT, Access.EDIT))
]
SubsViewer = Annotated[
    Principal, Depends(require_permission(Module.PORTAL_SUBSCRIPTIONS, Access.VIEW))
]
PaymentsViewer = Annotated[
    Principal, Depends(require_permission(Module.PORTAL_PAYMENTS, Access.VIEW))
]
_ERRORS: dict[int | str, dict[str, Any]] = {
    401: {"description": "Sin sesión"},
    403: {"description": "Sin permiso u organización cerrada"},
    404: {"description": "No existe en tu organización"},
}


def _customer(principal: Principal) -> UUID:
    assert principal.customer_id is not None  # noqa: S101 - garantizado por get_portal_session
    return principal.customer_id


# --- Organización --------------------------------------------------------------------------


@router.get("/account", responses=_ERRORS)
async def get_account(principal: AccountViewer, session: PortalSession) -> CustomerResponse:
    detail = await customer_service.get_customer(session, _customer(principal))
    return CustomerResponse.model_validate(detail.model_dump())


@router.patch("/account", responses=_ERRORS)
async def update_account(
    principal: AccountEditor,
    session: PortalSession,
    clock: Clk,
    request: Request,
    body: CustomerContactUpdate,
) -> CustomerResponse:
    """Correo, teléfono y dirección de contacto. La razón social y el documento los cambia
    Beytcorp."""
    return await customer_service.update_contact(
        session, principal.actor(request), clock, _customer(principal), body
    )


# --- Suscripciones -------------------------------------------------------------------------


@router.get("/tenancies", responses=_ERRORS)
async def list_tenancies(
    principal: SubsViewer, session: PortalSession, clock: Clk
) -> list[TenancyResponse]:
    """Los SaaS de la organización con su plan, vigencia y consumo."""
    tenancies = await commerce_repository.list_customer_tenancies(session, _customer(principal))
    return [await tenancy_service.get_tenancy(session, t.id, clock.today()) for t in tenancies]


@router.get("/tenancies/{tenancy_id}", responses=_ERRORS)
async def get_tenancy(
    _: SubsViewer, session: PortalSession, clock: Clk, tenancy_id: UUID
) -> TenancyResponse:
    return await tenancy_service.get_tenancy(session, tenancy_id, clock.today())


@router.get("/tenancies/{tenancy_id}/subscriptions", responses=_ERRORS)
async def list_subscriptions(
    _: SubsViewer, session: PortalSession, tenancy_id: UUID
) -> list[SubscriptionResponse]:
    """Historial de periodos y pagos, sin los anulados (solo los ve el owner, BC-23)."""
    return await subscription_service.list_history(session, tenancy_id, include_voided=False)


@router.get("/payments", responses=_ERRORS)
async def list_payments(
    _: PaymentsViewer,
    session: PortalSession,
    params: Annotated[PageQuery, Depends(page_query(PAYMENT_SORT))],
) -> OffsetPage[PaymentListItem]:
    return await list_payment_items(session, params, include_voided=False)
