"""Clientes para el staff (`/admin/customers`) y sus usuarios del portal."""

from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.audit.service import Actor
from app.core.database import get_staff_session
from app.customers import service
from app.customers.schemas import (
    CustomerCreate,
    CustomerDetail,
    CustomerListItem,
    CustomerUpdate,
    TaxIdCorrection,
)
from app.iam import user_service
from app.iam.dependencies import staff_actor, staff_idempotent
from app.iam.models import UserRole
from app.iam.permissions import Access, Module
from app.iam.repository import USER_SORT
from app.iam.schemas import PasswordReset, PortalUserCreate, UserResponse
from app.shared.clock import Clock, get_clock
from app.shared.pagination import OffsetPage, PageQuery, page_query

router = APIRouter(prefix="/admin/customers", tags=["admin-customers"])

Viewer = Annotated[Actor, Depends(staff_actor(Module.CUSTOMERS, Access.VIEW))]
Editor = Annotated[Actor, Depends(staff_actor(Module.CUSTOMERS, Access.EDIT))]
StaffSession = Annotated[AsyncSession, Depends(get_staff_session, scope="function")]
Clk = Annotated[Clock, Depends(get_clock)]
_ERRORS: dict[int | str, dict[str, Any]] = {
    401: {"description": "Sin sesión"},
    403: {"description": "Sin permiso"},
}


@router.get("", responses=_ERRORS)
async def list_customers(
    _: Viewer,
    session: StaffSession,
    params: Annotated[PageQuery, Depends(page_query(service.CUSTOMER_SORT))],
    search: Annotated[str | None, Query(min_length=2, max_length=100)] = None,
) -> OffsetPage[CustomerListItem]:
    return await service.list_customers(session, params, search=search)


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    responses={**_ERRORS, 409: {"description": "Documento o correo ya registrados"}},
)
@staff_idempotent()
async def create_customer(
    actor: Editor, session: StaffSession, body: CustomerCreate
) -> CustomerDetail:
    return await service.create_customer(session, actor, body)


@router.get("/{customer_id}", responses=_ERRORS)
async def get_customer(_: Viewer, session: StaffSession, customer_id: UUID) -> CustomerDetail:
    return await service.get_customer(session, customer_id)


@router.patch("/{customer_id}", responses=_ERRORS)
async def update_customer(
    actor: Editor, session: StaffSession, clock: Clk, customer_id: UUID, body: CustomerUpdate
) -> CustomerDetail:
    """Datos del cliente; el documento se corrige con `PUT /tax-id`. Cambiar el nombre sube la
    versión de la licencia (los SaaS la ven al consultarla)."""
    return await service.update_customer(session, actor, clock, customer_id, body)


@router.put(
    "/{customer_id}/tax-id",
    responses={
        **_ERRORS,
        409: {"description": "Documento ya registrado, o un SaaS ya recibió al cliente"},
        422: {"description": "Documento no válido o no lo admite un SaaS contratado"},
    },
)
async def correct_tax_id(
    actor: Editor, session: StaffSession, customer_id: UUID, body: TaxIdCorrection
) -> CustomerDetail:
    """Corrige un documento registrado por error (BC-01), con motivo. Solo mientras ningún SaaS
    haya recibido al cliente."""
    return await service.correct_tax_id(session, actor, customer_id, body)


# --- Usuarios del portal del cliente --------------------------------------------------------


@router.get("/{customer_id}/users", responses=_ERRORS)
async def list_customer_users(
    _: Viewer,
    session: StaffSession,
    customer_id: UUID,
    params: Annotated[PageQuery, Depends(page_query(USER_SORT))],
) -> OffsetPage[UserResponse]:
    await service.get_customer(session, customer_id)
    return await user_service.list_users(
        session, customer_id, params, search=None, role=None, is_active=None
    )


@router.post("/{customer_id}/users", status_code=status.HTTP_201_CREATED, responses=_ERRORS)
@staff_idempotent()
async def create_customer_user(
    actor: Editor, session: StaffSession, customer_id: UUID, body: PortalUserCreate
) -> UserResponse:
    """Crea el único usuario (administrador) de la empresa si aún no lo tiene (BC-21)."""
    await service.get_customer(session, customer_id)
    return await user_service.create_user(
        session,
        actor,
        customer_id,
        email=str(body.email),
        full_name=body.full_name,
        role=UserRole.CUSTOMER_ADMIN,
        temporary_password=body.temporary_password,
    )


@router.post(
    "/{customer_id}/users/{user_id}/reset-password",
    status_code=status.HTTP_204_NO_CONTENT,
    responses=_ERRORS,
)
@staff_idempotent()
async def reset_customer_user_password(
    actor: Editor,
    session: StaffSession,
    clock: Clk,
    customer_id: UUID,
    user_id: UUID,
    body: PasswordReset,
) -> Response:
    """Contraseña temporal para el administrador de la empresa: cierra sus sesiones."""
    await user_service.reset_password(
        session, actor, clock, customer_id, user_id, body.temporary_password
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
