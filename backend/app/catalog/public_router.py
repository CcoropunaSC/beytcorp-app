"""Catálogo público de SaaS (`/public/products`), sin autenticación. Lo consume la landing."""

from typing import Annotated

from fastapi import APIRouter, Depends, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.catalog import service
from app.catalog.schemas import PublicProduct
from app.core.database import get_session
from app.core.errors import NotFoundError

router = APIRouter(prefix="/public/products", tags=["public"])

Session = Annotated[AsyncSession, Depends(get_session, scope="function")]
# El catálogo es igual para todos: se puede cachear unos minutos en el CDN y en Next.js.
CACHE = "public, max-age=60, stale-while-revalidate=300"


@router.get("")
async def list_public_products(session: Session, response: Response) -> list[PublicProduct]:
    """SaaS publicados con sus módulos, capturas y planes públicos."""
    response.headers["Cache-Control"] = CACHE
    return await service.public_catalog(session)


@router.get("/{code}", responses={404: {"description": "No existe o no está publicado"}})
async def get_public_product(code: str, session: Session, response: Response) -> PublicProduct:
    found = await service.public_catalog(session, code)
    if not found:
        raise NotFoundError("El SaaS no existe.")
    response.headers["Cache-Control"] = CACHE
    return found[0]
