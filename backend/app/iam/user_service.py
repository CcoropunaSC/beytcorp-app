"""Usuarios del staff y del portal: alta, edición y baja (staff) y contraseña temporal.

Una sola implementación con un ámbito explícito: `customer_id` None = staff; un UUID = usuarios
del portal de ese cliente. `iam.users` no tiene RLS, así que el repositorio filtra el ámbito y un
usuario de otro ámbito se responde 404.

- Portal (BC-21): cada empresa tiene un único usuario, su administrador (`customer_admin`). Lo crea
  el owner (al dar de alta la empresa o después, si no lo tiene) y solo se le restablece la
  contraseña; no se edita, no se da de baja ni se elimina (el cierre de la empresa lo bloquea).
  La base lo garantiza con un índice único por `customer_id`.
- Staff: queda al menos un `owner` activo.
"""

from typing import Any
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.audit import service as audit
from app.audit.service import Actor
from app.core.errors import BusinessRuleViolation, ConflictError, NotFoundError
from app.core.security import hash_password
from app.iam import repository
from app.iam.models import SessionRevokedReason, User, UserRole
from app.iam.schemas import UserResponse
from app.shared.clock import Clock
from app.shared.pagination import OffsetPage, PageQuery

USER_NOT_FOUND = "El usuario no existe."
CUSTOMER_HAS_USER = (
    "La empresa ya tiene su usuario administrador. Restablece su contraseña si la olvidó."
)
LAST_OWNER = "Debe quedar al menos un owner activo."


def _snapshot(user: User) -> dict[str, Any]:
    """Datos del usuario para la bitácora; nunca el hash de la contraseña."""
    return {
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role.value,
        "is_active": user.is_active,
    }


def _admin_role(customer_id: UUID | None) -> UserRole:
    return UserRole.OWNER if customer_id is None else UserRole.CUSTOMER_ADMIN


async def _lock(session: AsyncSession, customer_id: UUID | None) -> None:
    if customer_id is not None:
        await repository.lock_customer_users(session, customer_id)


async def _other_active_admins(
    session: AsyncSession, customer_id: UUID | None, user_id: UUID | None
) -> int:
    scope = User.customer_id.is_(None) if customer_id is None else User.customer_id == customer_id
    query = select(func.count()).where(scope, User.role == _admin_role(customer_id), User.is_active)
    if user_id is not None:
        query = query.where(User.id != user_id)
    return int((await session.execute(query)).scalar_one())


async def _ensure_single_customer_user(session: AsyncSession, customer_id: UUID | None) -> None:
    """BC-21: una empresa tiene un único usuario (activo o no)."""
    if customer_id is None:
        return
    exists = select(func.count()).where(User.customer_id == customer_id)
    if int((await session.execute(exists)).scalar_one()) > 0:
        raise BusinessRuleViolation("BC-21", CUSTOMER_HAS_USER)


async def list_users(
    session: AsyncSession,
    customer_id: UUID | None,
    params: PageQuery,
    *,
    search: str | None,
    role: UserRole | None,
    is_active: bool | None,
) -> OffsetPage[UserResponse]:
    users, total = await repository.list_scoped_users(
        session, customer_id, params, search=search, role=role, is_active=is_active
    )
    return OffsetPage[UserResponse].of(
        [UserResponse.model_validate(u) for u in users], total, params
    )


async def get_user(session: AsyncSession, customer_id: UUID | None, user_id: UUID) -> UserResponse:
    user = await repository.get_scoped_user(session, customer_id, user_id)
    if user is None:
        raise NotFoundError(USER_NOT_FOUND)
    return UserResponse.model_validate(user)


async def create_user(
    session: AsyncSession,
    actor: Actor,
    customer_id: UUID | None,
    *,
    email: str,
    full_name: str,
    role: UserRole,
    temporary_password: str,
) -> UserResponse:
    await _lock(session, customer_id)
    if await repository.get_by_email(session, email):
        raise ConflictError("Ya existe un usuario con ese correo.", code="email_taken")
    await _ensure_single_customer_user(session, customer_id)

    user = User(
        customer_id=customer_id,
        email=email,
        full_name=full_name,
        role=role,
        password_hash=await hash_password(temporary_password),
        must_change_password=True,  # la contraseña la asignó otra persona
    )
    session.add(user)
    await session.flush()
    await session.refresh(user)
    await audit.record(
        session,
        actor,
        action="user.created",
        entity_type="user",
        entity_id=user.id,
        customer_id=customer_id,
        after=_snapshot(user),
    )
    return UserResponse.model_validate(user)


async def update_user(
    session: AsyncSession,
    actor: Actor,
    customer_id: UUID | None,
    user_id: UUID,
    changes: dict[str, Any],
) -> UserResponse:
    """Edita nombre, rol o estado de un usuario del staff (el del portal no se edita, BC-21).
    Desactivar cierra sus sesiones (trigger)."""
    await _lock(session, customer_id)
    user = await repository.get_scoped_user(session, customer_id, user_id, for_update=True)
    if user is None:
        raise NotFoundError(USER_NOT_FOUND)
    before = _snapshot(user)
    new_role = UserRole(changes["role"]) if "role" in changes else user.role
    new_active = changes.get("is_active", user.is_active)
    admin_role = _admin_role(customer_id)
    loses_admin = (
        user.role == admin_role and user.is_active and (new_role != admin_role or not new_active)
    )
    if loses_admin and await _other_active_admins(session, customer_id, user.id) == 0:
        raise BusinessRuleViolation("last_owner", LAST_OWNER)

    if "full_name" in changes:
        user.full_name = changes["full_name"]
    user.role, user.is_active = new_role, new_active
    await session.flush()
    await session.refresh(user)
    after = _snapshot(user)
    if after != before:
        await audit.record(
            session,
            actor,
            action="user.updated",
            entity_type="user",
            entity_id=user.id,
            customer_id=customer_id,
            before=before,
            after=after,
        )
    return UserResponse.model_validate(user)


async def reset_password(
    session: AsyncSession,
    actor: Actor,
    clock: Clock,
    customer_id: UUID | None,
    user_id: UUID,
    temporary_password: str,
) -> None:
    """Asigna una contraseña temporal, cierra sus sesiones y exige cambiarla al ingresar."""
    if user_id == actor.user_id:
        raise ConflictError(
            "Para cambiar tu propia contraseña usa la opción de cambio de contraseña.",
            code="use_change_password",
        )
    user = await repository.get_scoped_user(session, customer_id, user_id, for_update=True)
    if user is None:
        raise NotFoundError(USER_NOT_FOUND)
    user.password_hash = await hash_password(temporary_password)
    user.must_change_password = True
    user.password_changed_at = None
    await repository.revoke_user_sessions(
        session, user.id, SessionRevokedReason.PASSWORD_CHANGED, clock.now()
    )
    await audit.record(
        session,
        actor,
        action="user.password_reset",
        entity_type="user",
        entity_id=user.id,
        customer_id=customer_id,
    )
