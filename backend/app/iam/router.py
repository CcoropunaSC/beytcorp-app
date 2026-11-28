"""Endpoints de autenticación, comunes al staff y al portal.

La API entrega los tokens en el cuerpo; el BFF de Next.js los guarda en cookies httpOnly y
agrega la protección CSRF. La API no usa cookies.
"""

from typing import Any

from fastapi import APIRouter, Depends, Request, Response, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_session
from app.customers.models import Customer
from app.iam import service
from app.iam.dependencies import (
    Principal,
    get_authenticated_principal,
    get_principal_allowing_password_change,
)
from app.iam.permissions import Grant, Module, grants_for
from app.iam.schemas import (
    AuthUser,
    ChangePasswordRequest,
    LoginRequest,
    RefreshRequest,
    TokenResponse,
)
from app.shared.clock import Clock, get_clock

router = APIRouter(prefix="/auth", tags=["auth"])

AnyPrincipal = Depends(get_principal_allowing_password_change)
SessionPrincipal = Depends(get_authenticated_principal)

_ERRORS: dict[int | str, dict[str, Any]] = {401: {"description": "Credenciales o sesión inválidas"}}
_BLOCKED: dict[int | str, dict[str, Any]] = {403: {"description": "Organización cerrada"}}


class CustomerSummary(BaseModel):
    id: Any
    legal_name: str
    display_name: str


class MeResponse(AuthUser):
    permissions: dict[Module, Grant] = Field(
        description="Módulos a los que el rol tiene acceso; la web oculta los demás"
    )
    customer: CustomerSummary | None = Field(description="Organización del usuario del portal")


def _to_response(tokens: service.IssuedTokens) -> TokenResponse:
    return TokenResponse(
        access_token=tokens.access_token,
        expires_in=tokens.expires_in,
        refresh_token=tokens.refresh_token,
        refresh_expires_at=tokens.refresh_expires_at,
        user=AuthUser.model_validate(tokens.user),
    )


@router.post(
    "/login",
    responses={**_ERRORS, **_BLOCKED, 429: {"description": "Bloqueo por intentos fallidos"}},
)
async def login(
    body: LoginRequest,
    request: Request,
    session: AsyncSession = Depends(get_session, scope="function"),
    clock: Clock = Depends(get_clock),
) -> TokenResponse:
    """Inicia sesión con correo y contraseña (staff o portal)."""
    client = service.ClientInfo.from_raw(
        request.client.host if request.client else None, request.headers.get("user-agent")
    )
    return _to_response(await service.login(session, clock, body.email, body.password, client))


@router.post("/refresh", responses={**_ERRORS, **_BLOCKED})
async def refresh(
    body: RefreshRequest,
    session: AsyncSession = Depends(get_session, scope="function"),
    clock: Clock = Depends(get_clock),
) -> TokenResponse:
    """Entrega un token de acceso nuevo y rota el token de refresco."""
    return _to_response(await service.refresh(session, clock, body.refresh_token))


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT, responses=_ERRORS)
async def logout(
    principal: Principal = SessionPrincipal,
    session: AsyncSession = Depends(get_session, scope="function"),
    clock: Clock = Depends(get_clock),
) -> Response:
    await service.logout(session, clock, principal.session_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/me", responses={**_ERRORS, **_BLOCKED})
async def me(
    principal: Principal = AnyPrincipal,
    session: AsyncSession = Depends(get_session, scope="function"),
) -> MeResponse:
    """Usuario de la sesión, sus permisos y, en el portal, su organización."""
    customer = None
    if principal.customer_id is not None:  # ensure_customer_access ya fijó el cliente (RLS)
        found = await session.scalar(select(Customer).where(Customer.id == principal.customer_id))
        if found is not None:
            customer = CustomerSummary(
                id=found.id, legal_name=found.legal_name, display_name=found.display_name
            )
    return MeResponse(
        **principal.user.model_dump(), permissions=grants_for(principal.role), customer=customer
    )


@router.post(
    "/change-password",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={**_ERRORS, **_BLOCKED, 422: {"description": "Contraseña actual incorrecta"}},
)
async def change_password(
    body: ChangePasswordRequest,
    principal: Principal = AnyPrincipal,
    session: AsyncSession = Depends(get_session, scope="function"),
    clock: Clock = Depends(get_clock),
) -> Response:
    """Cambia la contraseña (obligatorio si la asignó otra persona). Cierra las demás sesiones."""
    await service.change_password(
        session,
        clock,
        user_id=principal.user_id,
        session_id=principal.session_id,
        current_password=body.current_password,
        new_password=body.new_password,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
