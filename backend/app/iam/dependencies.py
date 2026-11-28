"""Dependencias de autenticación, autorización y sesión de base de datos.

Uso en un router del staff:

    @router.get("/customers")
    async def list_customers(
        actor: Annotated[Actor, Depends(staff_actor(Module.CUSTOMERS, Access.VIEW))],
        session: Annotated[AsyncSession, Depends(get_staff_session, scope="function")],
    ): ...

Uso en un router del portal:

    @router.get("/portal/tenancies")
    async def list_tenancies(
        principal: Annotated[Principal, Depends(require_permission(Module.PORTAL_..., ...))],
        session: Annotated[AsyncSession, Depends(get_portal_session)],
    ): ...
"""

from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from typing import ParamSpec, TypeVar
from uuid import UUID

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.audit.service import Actor
from app.core.context import customer_id_var, user_id_var
from app.core.database import get_session, get_staff_session, set_customer
from app.core.errors import AuthenticationError, PermissionDeniedError
from app.core.idempotency import IdempotencyScope, idempotent
from app.core.security import SESSION_EXPIRED, decode_access_token
from app.iam import access, repository
from app.iam.models import UserRole
from app.iam.permissions import Access, Module, can
from app.iam.schemas import AuthUser
from app.shared.clock import Clock, get_clock

_bearer = HTTPBearer(auto_error=False)
P = ParamSpec("P")
R = TypeVar("R")
NO_PERMISSION = "No tienes permiso para realizar esta acción."


@dataclass(frozen=True, slots=True)
class Principal:
    user_id: UUID
    customer_id: UUID | None
    role: UserRole
    session_id: UUID
    user: AuthUser

    @property
    def is_staff(self) -> bool:
        return self.customer_id is None

    def actor(self, request: Request) -> Actor:
        return Actor.from_request(self.user_id, self.role, request)


async def get_authenticated_principal(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    session: AsyncSession = Depends(get_session, scope="function"),
    clock: Clock = Depends(get_clock),
) -> Principal:
    """Usuario autenticado, validado contra la base en cada petición (401 si no).

    Se relee el usuario y su sesión: un usuario desactivado o una sesión cerrada pierden el
    acceso de inmediato, y el rol vigente es el de la base, no el que viajaba en el token.
    No comprueba la organización ni el cambio de contraseña: úsala solo en `/auth/logout`.
    """
    if credentials is None:
        raise AuthenticationError("Inicia sesión para continuar.")
    claims = decode_access_token(credentials.credentials)
    found = await repository.get_session_with_user(session, claims.session_id, claims.user_id)
    if found is None:
        raise AuthenticationError(SESSION_EXPIRED)
    user_session, user = found
    if (
        not user_session.is_usable(clock.now())
        or not user.is_active
        or user.customer_id != claims.customer_id
    ):
        raise AuthenticationError(SESSION_EXPIRED)

    user_id_var.set(str(user.id))
    customer_id_var.set(str(user.customer_id) if user.customer_id else None)
    return Principal(
        user_id=user.id,
        customer_id=user.customer_id,
        role=user.role,
        session_id=user_session.id,
        user=AuthUser.model_validate(user),
    )


async def get_principal_allowing_password_change(
    principal: Principal = Depends(get_authenticated_principal),
    session: AsyncSession = Depends(get_session, scope="function"),
) -> Principal:
    """Usuario con acceso: el staff, o un usuario del portal de una organización abierta.

    No exige el cambio de contraseña pendiente: úsala solo en `/auth/me` y
    `/auth/change-password`.
    """
    if principal.customer_id is not None:
        await access.ensure_customer_access(session, principal.customer_id)
    return principal


async def get_principal(
    principal: Principal = Depends(get_principal_allowing_password_change),
) -> Principal:
    """Usuario con acceso que ya no tiene un cambio de contraseña pendiente.

    Orden: sesión y usuario activo (401) → organización abierta (403) → contraseña (403).
    """
    if principal.user.must_change_password:
        raise PermissionDeniedError(
            "Debes cambiar tu contraseña antes de continuar.", code="password_change_required"
        )
    return principal


def require_permission(module: Module, level: Access) -> Callable[..., Awaitable[Principal]]:
    """Exige el permiso de la matriz; si no, 403. La UI oculta lo que no corresponde, pero la
    API es la que autoriza."""

    async def _check(principal: Principal = Depends(get_principal)) -> Principal:
        if not can(principal.role, module, level):
            raise PermissionDeniedError(NO_PERMISSION)
        return principal

    return _check


def staff_actor(module: Module, level: Access) -> Callable[..., Awaitable[Actor]]:
    """Permiso de un módulo del staff y el actor para la bitácora.

    El trabajo se hace con `Depends(get_staff_session, scope="function")`: rol del staff, que no
    pasa por RLS. Ningún endpoint del portal debe usar esa sesión.
    """

    async def _actor(
        request: Request, principal: Principal = Depends(require_permission(module, level))
    ) -> Actor:
        if not principal.is_staff:  # la matriz ya lo impide; defensa en profundidad
            raise PermissionDeniedError(NO_PERMISSION)
        return principal.actor(request)

    return _actor


async def get_portal_principal(principal: Principal = Depends(get_principal)) -> Principal:
    if principal.customer_id is None:
        raise PermissionDeniedError("Esta operación es solo para usuarios del portal de clientes.")
    return principal


async def get_portal_session(
    principal: Principal = Depends(get_portal_principal),
    session: AsyncSession = Depends(get_session, scope="function"),
) -> AsyncSession:
    """Sesión de la petición con `app.customer_id` fijado: toda consulta pasa por RLS."""
    assert principal.customer_id is not None  # noqa: S101 - garantizado por get_portal_principal
    await set_customer(session, principal.customer_id)
    return session


async def _portal_scope(
    principal: Principal = Depends(get_portal_principal),
    session: AsyncSession = Depends(get_portal_session),
) -> IdempotencyScope:
    return IdempotencyScope(
        session=session, user_id=principal.user_id, customer_id=principal.customer_id
    )


async def _staff_scope(
    principal: Principal = Depends(get_principal),
    session: AsyncSession = Depends(get_staff_session, scope="function"),
) -> IdempotencyScope:
    return IdempotencyScope(session=session, user_id=principal.user_id, customer_id=None)


def portal_idempotent(
    *, required: bool = False
) -> Callable[[Callable[P, Awaitable[R]]], Callable[P, Awaitable[R]]]:
    """`Idempotency-Key` en un endpoint del portal que usa `get_portal_session`."""
    return idempotent(_portal_scope, required=required)


def staff_idempotent(
    *, required: bool = False
) -> Callable[[Callable[P, Awaitable[R]]], Callable[P, Awaitable[R]]]:
    """`Idempotency-Key` en un endpoint del staff que usa `get_staff_session`."""
    return idempotent(_staff_scope, required=required)
