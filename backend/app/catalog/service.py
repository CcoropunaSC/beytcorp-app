"""Catálogo de SaaS: productos y contenido público (BC-03).

Los cambios los hace el owner con la sesión del staff y se auditan. El catálogo público solo
muestra SaaS publicados y sus planes públicos y activos.
"""

from typing import Any
from uuid import UUID

from sqlalchemy import exists, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.audit import service as audit
from app.audit.service import Actor
from app.catalog.models import (
    Product,
    ProductHighlight,
    ProductScreenshot,
    ProductStatus,
)
from app.catalog.schemas import (
    ContentUpdate,
    HighlightResponse,
    ProductCreate,
    ProductDetail,
    ProductResponse,
    ProductUpdate,
    PublicPlan,
    PublicPrice,
    PublicProduct,
    ScreenshotResponse,
    join_tags,
)
from app.commerce import repository as commerce_repository
from app.commerce.models import CYCLE_ORDER, Plan
from app.core.errors import ConflictError, NotFoundError

PRODUCT_NOT_FOUND = "El SaaS no existe."


def _detail_query() -> Any:
    return select(Product).options(
        selectinload(Product.highlights),
        selectinload(Product.screenshots),
    )


def _snapshot(product: Product) -> dict[str, Any]:
    return {
        "code": product.code,
        "name": product.name,
        "status": product.status.value,
        "app_url": product.app_url,
        "accent": product.accent,
        "tags": product.tags,
        "sort_order": product.sort_order,
        "show_plans": product.show_plans,
    }


async def list_products(
    session: AsyncSession, status: ProductStatus | None
) -> list[ProductResponse]:
    query = select(Product).order_by(Product.sort_order, Product.name)
    if status is not None:
        query = query.where(Product.status == status)
    return [ProductResponse.model_validate(p) for p in await session.scalars(query)]


async def get_product(session: AsyncSession, product_id: UUID) -> ProductDetail:
    product = (await session.scalars(_detail_query().where(Product.id == product_id))).one_or_none()
    if product is None:
        raise NotFoundError(PRODUCT_NOT_FOUND)
    return ProductDetail.model_validate(product)


async def create_product(session: AsyncSession, actor: Actor, data: ProductCreate) -> ProductDetail:
    if await session.scalar(select(exists().where(Product.code == data.code))):
        raise ConflictError(
            f"Ya existe un SaaS con el código '{data.code}'.", code="product_code_taken"
        )
    product = Product(**data.model_dump(exclude={"tags"}), tags=join_tags(data.tags))
    session.add(product)
    await session.flush()
    await _audit(session, actor, "product.created", product.id, after=_snapshot(product))
    session.expunge(product)
    return await get_product(session, product.id)


async def update_product(
    session: AsyncSession, actor: Actor, product_id: UUID, data: ProductUpdate
) -> ProductDetail:
    product = await _lock(session, product_id)
    before = _snapshot(product)
    for field, value in data.changes().items():
        setattr(product, field, join_tags(value) if field == "tags" else value)
    await session.flush()
    if _snapshot(product) != before:
        await _audit(session, actor, "product.updated", product.id, before, _snapshot(product))
    session.expire(product)
    return await get_product(session, product_id)


async def delete_product(session: AsyncSession, actor: Actor, product_id: UUID) -> None:
    """BC-03: un SaaS con planes no se elimina; se retira."""
    product = await _lock(session, product_id)
    if await session.scalar(select(exists().where(Plan.product_id == product_id))):
        raise ConflictError(
            "El SaaS tiene planes. Retíralo en lugar de eliminarlo.", code="product_in_use"
        )
    before = _snapshot(product)
    await session.delete(product)
    await session.flush()
    await _audit(session, actor, "product.deleted", product_id, before=before)


async def replace_content(
    session: AsyncSession, actor: Actor, product_id: UUID, data: ContentUpdate
) -> ProductDetail:
    product = (
        await session.scalars(
            _detail_query().where(Product.id == product_id).with_for_update(of=Product)
        )
    ).one_or_none()
    if product is None:
        raise NotFoundError(PRODUCT_NOT_FOUND)
    product.highlights = [
        ProductHighlight(**h.model_dump(), sort_order=i) for i, h in enumerate(data.highlights)
    ]
    product.screenshots = [
        ProductScreenshot(**s.model_dump(), sort_order=i) for i, s in enumerate(data.screenshots)
    ]
    await session.flush()
    await _audit(
        session,
        actor,
        "product.content_updated",
        product.id,
        after={"highlights": len(data.highlights), "screenshots": len(data.screenshots)},
    )
    session.expire(product)
    return await get_product(session, product_id)


async def _lock(session: AsyncSession, product_id: UUID) -> Product:
    product = await session.scalar(
        select(Product).where(Product.id == product_id).with_for_update()
    )
    if product is None:
        raise NotFoundError(PRODUCT_NOT_FOUND)
    return product


async def _audit(
    session: AsyncSession,
    actor: Actor,
    action: str,
    entity_id: UUID,
    before: dict[str, Any] | None = None,
    after: dict[str, Any] | None = None,
) -> None:
    entity = action.split(".")[0]
    await audit.record(
        session,
        actor,
        action=action,
        entity_type=entity,
        entity_id=entity_id,
        customer_id=None,
        before=before,
        after=after,
    )


# --- Catálogo público ----------------------------------------------------------------------


def _public_plan(plan: Plan) -> PublicPlan:
    prices = sorted(plan.prices, key=lambda p: CYCLE_ORDER.index(p.billing_cycle))
    return PublicPlan(
        code=plan.code,
        name=plan.name,
        description=plan.description,
        currency=plan.currency,
        trial_days=plan.trial_days,
        is_featured=plan.is_featured,
        prices=[
            PublicPrice(
                billing_cycle=p.billing_cycle,
                price=p.price,
                monthly_equivalent=p.monthly_equivalent,
            )
            for p in prices
        ],
    )


async def public_catalog(session: AsyncSession, code: str | None = None) -> list[PublicProduct]:
    query = (
        select(Product)
        .options(selectinload(Product.highlights), selectinload(Product.screenshots))
        .where(Product.status == ProductStatus.PUBLISHED)
        .order_by(Product.sort_order, Product.name)
    )
    if code is not None:
        query = query.where(Product.code == code)
    products = list(await session.scalars(query))
    result = []
    for product in products:
        plans = (
            await commerce_repository.list_plans(session, product_id=product.id, public_only=True)
            if product.show_plans
            else []
        )
        result.append(
            PublicProduct(
                code=product.code,
                name=product.name,
                tagline=product.tagline,
                description=product.description,
                tags=product.tags,
                accent=product.accent,
                highlights=[HighlightResponse.model_validate(h) for h in product.highlights],
                screenshots=[ScreenshotResponse.model_validate(s) for s in product.screenshots],
                show_plans=product.show_plans,
                plans=[_public_plan(p) for p in plans],
            )
        )
    return result
