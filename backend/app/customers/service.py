"""Clientes (organizaciones): alta, edición, corrección del documento y consulta (BC-01).

Corre con la sesión del staff, salvo `update_contact` (portal, con RLS). Cambiar la razón social,
el nombre comercial o el documento sube la versión de la licencia de sus tenencias: cada SaaS lo
ve en su próxima consulta.
"""

from typing import Any
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.audit import service as audit
from app.audit.service import Actor
from app.catalog.models import Product
from app.commerce import repository as commerce_repository
from app.commerce.models import Tenancy
from app.core.errors import BusinessRuleViolation, ConflictError, NotFoundError
from app.customers.models import Customer
from app.customers.schemas import (
    CustomerContactUpdate,
    CustomerCreate,
    CustomerDetail,
    CustomerListItem,
    CustomerResponse,
    CustomerUpdate,
    TaxIdCorrection,
)
from app.iam import user_service
from app.iam.models import UserRole
from app.integration.license import bump_license
from app.shared.clock import Clock
from app.shared.pagination import OffsetPage, PageQuery, SortSpec, paginate_offset
from app.shared.search import contains_folded, folded

CUSTOMER_NOT_FOUND = "El cliente no existe."
NAME_FIELDS = ("legal_name", "trade_name")

TENANCY_COUNT = (
    select(func.count())
    .where(Tenancy.customer_id == Customer.id)
    .correlate(Customer)
    .scalar_subquery()
)
CUSTOMER_SORT = SortSpec(
    {
        "legal_name": folded(Customer.legal_name),
        "tax_id": Customer.tax_id,
        "created_at": Customer.created_at,
    },
    default="-created_at",
    tiebreak=Customer.id,
)


def _snapshot(customer: Customer) -> dict[str, Any]:
    return {
        "tax_id_type": customer.tax_id_type.value,
        "tax_id": customer.tax_id,
        "legal_name": customer.legal_name,
        "trade_name": customer.trade_name,
        "email": customer.email,
        "phone": customer.phone,
        "address": customer.address,
    }


async def _get(session: AsyncSession, customer_id: UUID, *, for_update: bool = False) -> Customer:
    query = select(Customer).where(Customer.id == customer_id)
    if for_update:
        query = query.with_for_update()
    customer = await session.scalar(query)
    if customer is None:
        raise NotFoundError(CUSTOMER_NOT_FOUND)
    return customer


async def list_customers(
    session: AsyncSession,
    params: PageQuery,
    *,
    search: str | None,
) -> OffsetPage[CustomerListItem]:
    query = select(Customer, TENANCY_COUNT.label("tenancy_count"))
    if search:
        query = query.where(
            contains_folded(Customer.legal_name, search)
            | contains_folded(func.coalesce(Customer.trade_name, ""), search)
            | Customer.tax_id.startswith(search)
        )
    rows, total = await paginate_offset(session, query, CUSTOMER_SORT, params)
    items = [
        CustomerListItem.model_validate(
            {**CustomerResponse.model_validate(c).model_dump(), "tenancy_count": n}
        )
        for c, n in rows
    ]
    return OffsetPage[CustomerListItem].of(items, total, params)


async def _received_by(session: AsyncSession, customer_id: UUID) -> list[str]:
    """SaaS que ya recibieron al cliente (consultaron la licencia de alguna de sus tenencias)."""
    rows = await session.scalars(
        select(Product.name)
        .join(Tenancy, Tenancy.product_id == Product.id)
        .where(Tenancy.customer_id == customer_id, Tenancy.provisioned_at.is_not(None))
        .order_by(Product.name)
    )
    return list(rows)


async def get_customer(session: AsyncSession, customer_id: UUID) -> CustomerDetail:
    customer = await _get(session, customer_id)
    detail = CustomerDetail.model_validate(customer)
    detail.tax_id_editable = not await _received_by(session, customer_id)
    return detail


async def correct_tax_id(
    session: AsyncSession, actor: Actor, customer_id: UUID, data: TaxIdCorrection
) -> CustomerDetail:
    """BC-01: corrige un documento registrado por error. Solo mientras ningún SaaS haya recibido
    al cliente (el SaaS ya habría creado la empresa con el documento anterior) y si el nuevo
    cumple el documento que exige cada SaaS que ya tiene contratado (BC-09)."""
    customer = await _get(session, customer_id, for_update=True)
    received = await _received_by(session, customer_id)
    if received:
        raise ConflictError(
            "El documento ya no se puede corregir: " + ", ".join(received) + " ya recibió a "
            "este cliente con su documento actual.",
            code="tax_id_locked",
        )
    if (customer.tax_id_type, customer.tax_id) == (data.tax_id_type, data.tax_id):
        return await get_customer(session, customer_id)
    taken = select(Customer.id).where(
        Customer.tax_id_type == data.tax_id_type,
        Customer.tax_id == data.tax_id,
        Customer.id != customer_id,
    )
    if await session.scalar(taken):
        raise ConflictError("Ya existe un cliente con ese documento.", code="customer_tax_id_taken")
    tenancies = await commerce_repository.list_customer_tenancies(session, customer_id)
    for tenancy in tenancies:
        product = await session.get(Product, tenancy.product_id)
        assert product is not None  # noqa: S101 - FK
        required = product.required_tax_id_type
        if required and data.tax_id_type != required:
            raise BusinessRuleViolation(
                "BC-09", f"{product.name} exige clientes con {required.value.upper()}."
            )
    before = {"tax_id_type": customer.tax_id_type.value, "tax_id": customer.tax_id}
    customer.tax_id_type, customer.tax_id = data.tax_id_type, data.tax_id
    await session.flush()
    for tenancy in tenancies:
        await bump_license(session, tenancy)
    await audit.record(
        session,
        actor,
        action="customer.tax_id_corrected",
        entity_type="customer",
        entity_id=customer.id,
        customer_id=customer.id,
        before=before,
        after={"tax_id_type": data.tax_id_type.value, "tax_id": data.tax_id},
        reason=data.reason,
    )
    return await get_customer(session, customer_id)


async def create_customer(
    session: AsyncSession, actor: Actor, data: CustomerCreate
) -> CustomerDetail:
    taken = select(Customer.id).where(
        Customer.tax_id_type == data.tax_id_type, Customer.tax_id == data.tax_id
    )
    if await session.scalar(taken):
        raise ConflictError("Ya existe un cliente con ese documento.", code="customer_tax_id_taken")
    customer = Customer(**data.model_dump(exclude={"portal_admin"}))
    customer.email = customer.email.lower()
    session.add(customer)
    await session.flush()
    await session.refresh(customer)
    await audit.record(
        session,
        actor,
        action="customer.created",
        entity_type="customer",
        entity_id=customer.id,
        customer_id=customer.id,
        after=_snapshot(customer),
    )
    if data.portal_admin is not None:
        await user_service.create_user(
            session,
            actor,
            customer.id,
            email=str(data.portal_admin.email),
            full_name=data.portal_admin.full_name,
            role=UserRole.CUSTOMER_ADMIN,
            temporary_password=data.portal_admin.temporary_password,
        )
    return CustomerDetail.model_validate(customer)


async def _apply_changes(
    session: AsyncSession, actor: Actor, clock: Clock, customer: Customer, changes: dict[str, Any]
) -> None:
    before = _snapshot(customer)
    if changes.get("email"):
        changes["email"] = str(changes["email"]).lower()
    for field, value in changes.items():
        setattr(customer, field, value)
    await session.flush()
    after = _snapshot(customer)
    if after == before:
        return
    await audit.record(
        session,
        actor,
        action="customer.updated",
        entity_type="customer",
        entity_id=customer.id,
        customer_id=customer.id,
        before=before,
        after=after,
    )
    if any(before[f] != after[f] for f in NAME_FIELDS):
        for tenancy in await commerce_repository.list_customer_tenancies(session, customer.id):
            await bump_license(session, tenancy)  # el SaaS ve la nueva razón social


async def update_customer(
    session: AsyncSession, actor: Actor, clock: Clock, customer_id: UUID, data: CustomerUpdate
) -> CustomerDetail:
    customer = await _get(session, customer_id, for_update=True)
    await _apply_changes(session, actor, clock, customer, data.changes())
    await session.refresh(customer)
    return await get_customer(session, customer_id)


async def update_contact(
    session: AsyncSession,
    actor: Actor,
    clock: Clock,
    customer_id: UUID,
    data: CustomerContactUpdate,
) -> CustomerResponse:
    """El admin de la organización edita su contacto desde el portal (RLS)."""
    customer = await _get(session, customer_id, for_update=True)
    await _apply_changes(session, actor, clock, customer, data.changes())
    await session.refresh(customer)
    return CustomerResponse.model_validate(customer)
