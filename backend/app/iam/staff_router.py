"""Usuarios del staff de Beytcorp (`/admin/users`). Solo el owner."""

from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.audit.service import Actor
from app.core.database import get_staff_session
from app.iam import user_service
from app.iam.dependencies import staff_actor, staff_idempotent
from app.iam.models import UserRole
from app.iam.permissions import Access, Module
from app.iam.repository import USER_SORT
from app.iam.schemas import PasswordReset, StaffUserCreate, StaffUserUpdate, UserResponse
from app.shared.clock import Clock, get_clock
from app.shared.pagination import OffsetPage, PageQuery, page_query

router = APIRouter(prefix="/admin/users", tags=["admin-users"])

Owner = Annotated[Actor, Depends(staff_actor(Module.STAFF_USERS, Access.EDIT))]
StaffSession = Annotated[AsyncSession, Depends(get_staff_session, scope="function")]
_ERRORS: dict[int | str, dict[str, Any]] = {
    401: {"description": "Sin sesión"},
    403: {"description": "Solo el owner"},
}


@router.get("", responses=_ERRORS)
async def list_staff_users(
    _: Owner,
    session: StaffSession,
    params: Annotated[PageQuery, Depends(page_query(USER_SORT))],
    search: Annotated[str | None, Query(min_length=2, max_length=100)] = None,
    role: UserRole | None = None,
    is_active: bool | None = None,
) -> OffsetPage[UserResponse]:
    return await user_service.list_users(
        session, None, params, search=search, role=role, is_active=is_active
    )


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    responses={**_ERRORS, 409: {"description": "Correo ya registrado"}},
)
@staff_idempotent()
async def create_staff_user(
    actor: Owner, session: StaffSession, body: StaffUserCreate
) -> UserResponse:
    """Crea un usuario del staff con contraseña temporal; debe cambiarla al ingresar."""
    return await user_service.create_user(
        session,
        actor,
        None,
        email=str(body.email),
        full_name=body.full_name,
        role=UserRole(body.role.value),
        temporary_password=body.temporary_password,
    )


@router.patch("/{user_id}", responses={**_ERRORS, 404: {"description": "No existe"}})
async def update_staff_user(
    actor: Owner, session: StaffSession, user_id: UUID, body: StaffUserUpdate
) -> UserResponse:
    """Edita nombre, rol o estado. Debe quedar al menos un owner activo."""
    return await user_service.update_user(session, actor, None, user_id, body.changes())


@router.post("/{user_id}/reset-password", status_code=status.HTTP_204_NO_CONTENT, responses=_ERRORS)
@staff_idempotent()
async def reset_staff_password(
    actor: Owner,
    session: StaffSession,
    user_id: UUID,
    body: PasswordReset,
    clock: Annotated[Clock, Depends(get_clock)],
) -> Response:
    await user_service.reset_password(session, actor, clock, None, user_id, body.temporary_password)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
