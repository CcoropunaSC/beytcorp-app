"""Integración con los SaaS. La central no se conecta a ningún SaaS: cada SaaS consulta.

- `/admin/products/{id}/integration`: el owner genera la API key del SaaS.
- `/integration/*`: API para los SaaS, autenticada con su API key (`contracts/integration.md`).
"""

from datetime import datetime
from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.audit.service import Actor
from app.catalog.models import Product
from app.commerce.models import Tenancy
from app.core.database import get_staff_session
from app.core.errors import AuthenticationError, NotFoundError
from app.iam.dependencies import staff_actor
from app.iam.permissions import Access, Module
from app.integration import credentials_service
from app.integration.license import build_license
from app.integration.models import ProductCredentials
from app.integration.schemas import CredentialsStatus, License, RevealedSecret
from app.integration.signing import hash_api_key
from app.shared.clock import Clock, get_clock

StaffSession = Annotated[AsyncSession, Depends(get_staff_session, scope="function")]
Clk = Annotated[Clock, Depends(get_clock)]

# --- Staff ---------------------------------------------------------------------------------

admin_router = APIRouter(
    prefix="/admin/products/{product_id}/integration", tags=["admin-integration"]
)
Owner = Annotated[Actor, Depends(staff_actor(Module.INTEGRATIONS, Access.EDIT))]
_ERRORS: dict[int | str, dict[str, Any]] = {
    401: {"description": "Sin sesión"},
    403: {"description": "Solo el owner"},
}


@admin_router.get("", responses=_ERRORS)
async def get_integration(_: Owner, session: StaffSession, product_id: UUID) -> CredentialsStatus:
    return await credentials_service.get_status(session, product_id)


@admin_router.post("/api-key", responses=_ERRORS)
async def rotate_api_key(
    actor: Owner, session: StaffSession, clock: Clk, product_id: UUID
) -> RevealedSecret:
    """Genera una API key nueva para el SaaS. Se muestra una sola vez."""
    return await credentials_service.rotate_api_key(session, actor, clock, product_id)


# --- API para los SaaS ---------------------------------------------------------------------

saas_router = APIRouter(prefix="/integration", tags=["integration"])
_bearer = HTTPBearer(auto_error=False)
INVALID_KEY = "API key inválida."


async def get_saas_product(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    session: AsyncSession = Depends(get_staff_session, scope="function"),
) -> Product:
    """SaaS dueño de la API key. Solo ve sus propias tenencias."""
    if credentials is None:
        raise AuthenticationError(INVALID_KEY, code="invalid_api_key")
    product = await session.scalar(
        select(Product)
        .join(ProductCredentials, ProductCredentials.product_id == Product.id)
        .where(ProductCredentials.api_key_hash == hash_api_key(credentials.credentials))
    )
    if product is None:
        raise AuthenticationError(INVALID_KEY, code="invalid_api_key")
    return product


Saas = Annotated[Product, Depends(get_saas_product)]


async def _tenancy_of(session: AsyncSession, product: Product, tenancy_id: UUID) -> Tenancy:
    tenancy = await session.get(Tenancy, tenancy_id)
    if tenancy is None or tenancy.product_id != product.id:
        raise NotFoundError("El tenant no existe en este SaaS.")
    return tenancy


def _mark_provisioned(tenancies: list[Tenancy], clock: Clock) -> None:
    """La primera consulta del SaaS marca la tenencia como recibida (se ve en la consola).
    Sube `updated_at` pero no la versión: el SaaS la verá una vez más con `updated_since` y
    la ignorará."""
    for tenancy in tenancies:
        if tenancy.provisioned_at is None:
            tenancy.provisioned_at = clock.now()


@saas_router.get("/licenses")
async def list_licenses(
    product: Saas,
    session: StaffSession,
    clock: Clk,
    updated_since: datetime | None = None,
) -> list[License]:
    """Licencias de las tenencias del SaaS (puesta al día opcional, p. ej. al arrancar).
    Con `updated_since`, solo las que cambiaron desde ese momento."""
    query = select(Tenancy).where(Tenancy.product_id == product.id).order_by(Tenancy.created_at)
    if updated_since is not None:
        query = query.where(Tenancy.updated_at >= updated_since)
    tenancies = list(await session.scalars(query))
    _mark_provisioned(tenancies, clock)
    return [await build_license(session, t, clock.today(), clock.now()) for t in tenancies]


@saas_router.get(
    "/tenancies/{tenancy_id}/license", responses={404: {"description": "No es de este SaaS"}}
)
async def get_license(
    product: Saas, session: StaffSession, clock: Clk, tenancy_id: UUID
) -> License:
    """Licencia de un tenant: al iniciar sesión, con «Sincronizar ahora» o al darlo de alta."""
    tenancy = await _tenancy_of(session, product, tenancy_id)
    _mark_provisioned([tenancy], clock)
    return await build_license(session, tenancy, clock.today(), clock.now())
