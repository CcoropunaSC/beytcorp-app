"""Bitácora para el owner (`/admin/audit`). Solo lectura (BC-20)."""

from datetime import datetime
from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.audit.models import AuditLog
from app.audit.service import Actor, redact
from app.core.database import get_staff_session
from app.iam.dependencies import staff_actor
from app.iam.models import User
from app.iam.permissions import Access, Module
from app.shared.pagination import OffsetPage, PageQuery, SortSpec, page_query, paginate_offset

router = APIRouter(prefix="/admin/audit", tags=["admin-audit"])

AUDIT_SORT = SortSpec(
    {"occurred_at": AuditLog.occurred_at}, default="-occurred_at", tiebreak=AuditLog.id
)


class AuditLogRow(BaseModel):
    id: int
    occurred_at: datetime
    action: str
    entity_type: str
    entity_id: UUID | None
    customer_id: UUID | None
    actor_name: str
    actor_role: str | None
    reason: str | None
    before: Any
    after: Any
    ip_address: str | None


@router.get("/logs")
async def list_logs(
    _: Annotated[Actor, Depends(staff_actor(Module.AUDIT, Access.VIEW))],
    session: Annotated[AsyncSession, Depends(get_staff_session, scope="function")],
    params: Annotated[PageQuery, Depends(page_query(AUDIT_SORT))],
    action: Annotated[str | None, Query(max_length=80)] = None,
    entity_type: Annotated[str | None, Query(max_length=60)] = None,
    entity_id: UUID | None = None,
    customer_id: UUID | None = None,
) -> OffsetPage[AuditLogRow]:
    """Eventos críticos, del más reciente al más antiguo, con los secretos ocultos."""
    actor_name = func.coalesce(User.full_name, "Sistema").label("actor_name")
    query = select(AuditLog, actor_name).outerjoin(User, User.id == AuditLog.actor_user_id)
    for column, value in (
        (AuditLog.action, action),
        (AuditLog.entity_type, entity_type),
        (AuditLog.entity_id, entity_id),
        (AuditLog.customer_id, customer_id),
    ):
        if value is not None:
            query = query.where(column == value)
    rows, total = await paginate_offset(session, query, AUDIT_SORT, params)
    items = [
        AuditLogRow(
            id=log.id,
            occurred_at=log.occurred_at,
            action=log.action,
            entity_type=log.entity_type,
            entity_id=log.entity_id,
            customer_id=log.customer_id,
            actor_name=name,
            actor_role=log.actor_role,
            reason=log.reason,
            before=redact(log.before_data),
            after=redact(log.after_data),
            ip_address=str(log.ip_address) if log.ip_address else None,
        )
        for log, name in rows
    ]
    return OffsetPage[AuditLogRow].of(items, total, params)
