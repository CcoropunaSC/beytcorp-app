"""API key de cada SaaS (solo el owner).

De la API key solo se guarda su SHA-256 y un prefijo para reconocerla. Se muestra una sola vez al
generarla; generar otra invalida la anterior de inmediato. La central no se conecta a ningún SaaS:
cada SaaS consulta su licencia con esta clave (`contracts/integration.md`).
"""

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.audit import service as audit
from app.audit.service import Actor
from app.catalog.models import Product
from app.core.errors import NotFoundError
from app.integration.models import ProductCredentials
from app.integration.schemas import CredentialsStatus, RevealedSecret
from app.integration.signing import hash_api_key, new_api_key
from app.shared.clock import Clock


def _status(product_id: UUID, creds: ProductCredentials | None) -> CredentialsStatus:
    return CredentialsStatus(
        product_id=product_id,
        api_key_prefix=creds.api_key_prefix if creds else None,
        api_key_rotated_at=creds.api_key_rotated_at if creds else None,
    )


async def _locked(session: AsyncSession, product_id: UUID) -> ProductCredentials:
    if await session.get(Product, product_id) is None:
        raise NotFoundError("El SaaS no existe.")
    creds = await session.scalar(
        select(ProductCredentials)
        .where(ProductCredentials.product_id == product_id)
        .with_for_update()
    )
    if creds is None:
        creds = ProductCredentials(product_id=product_id)
        session.add(creds)
        await session.flush()
    return creds


async def get_status(session: AsyncSession, product_id: UUID) -> CredentialsStatus:
    if await session.get(Product, product_id) is None:
        raise NotFoundError("El SaaS no existe.")
    return _status(product_id, await session.get(ProductCredentials, product_id))


async def rotate_api_key(
    session: AsyncSession, actor: Actor, clock: Clock, product_id: UUID
) -> RevealedSecret:
    creds = await _locked(session, product_id)
    api_key = new_api_key()
    creds.api_key_hash = hash_api_key(api_key)
    creds.api_key_prefix = api_key[:10]
    creds.api_key_rotated_at = clock.now()
    await session.flush()
    await audit.record(
        session,
        actor,
        action="integration.api_key_rotated",
        entity_type="product",
        entity_id=product_id,
        customer_id=None,
    )
    return RevealedSecret(value=api_key, status=_status(product_id, creds))
