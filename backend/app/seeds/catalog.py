"""Catálogo inicial: los SaaS que mostraba la landing y Ferrexie, con sus planes.

    poetry run python -m app.seeds.catalog

Idempotente: un SaaS cuyo código ya existe no se toca. Los precios son de referencia; el owner
los ajusta creando planes nuevos (la configuración de un plan no se edita, BC-05).
"""

import asyncio
from decimal import Decimal
from typing import Any

from sqlalchemy import select

from app.audit.service import SYSTEM
from app.catalog.models import (
    Product,
    ProductHighlight,
    ProductScreenshot,
    ProductStatus,
)
from app.commerce.models import BillingCycle
from app.commerce.plan_service import create_plan
from app.commerce.schemas import PlanCreate, PriceInput
from app.core.database import dispose_engine, get_staff_sessionmaker
from app.customers.models import TaxIdType

M, Q, S, A = (
    BillingCycle.MONTHLY,
    BillingCycle.QUARTERLY,
    BillingCycle.SEMIANNUAL,
    BillingCycle.ANNUAL,
)

# (código, nombre, rank, prueba, destacado, precios mensual/trimestral/anual)
TIERS = [
    ("basico", "Básico", 10, 14, False, ("79", "219", "790")),
    ("pro", "Pro", 20, 0, True, ("149", "419", "1490")),
    ("empresa", "Empresa", 30, 0, False, ("299", "849", "2990")),
]
# Beneficios de cada plan, uno por línea: la landing los muestra como lista. Los límites reales
# los aplica cada SaaS según el código del plan (contracts/integration.md).
DESCRIPTIONS: dict[str, tuple[str, str, str]] = {
    "ferrexie": (
        "Hasta 3 usuarios\nHasta 1,000 productos\n1,500 ventas al mes",
        "Hasta 10 usuarios\nHasta 10,000 productos\n10,000 ventas al mes\n"
        "Facturación electrónica SUNAT",
        "Usuarios ilimitados\nProductos ilimitados\nVentas ilimitadas\n"
        "Facturación electrónica SUNAT",
    ),
}
DEFAULT_DESCRIPTIONS = ("Hasta 3 usuarios", "Hasta 10 usuarios", "Usuarios ilimitados")

PRODUCTS: list[dict[str, Any]] = [
    {
        "code": "ferrexie",
        "name": "Ferrexie",
        "tagline": "Gestión integral para ferreterías",
        "description": "Venta en mostrador, inventario por presentaciones, listas de precios, "
        "cotizaciones, cuenta corriente y facturación electrónica con SUNAT.",
        "tags": "Ferreterías",
        "accent": "primary",
        "required_tax_id_type": TaxIdType.RUC,
        "highlights": [
            ("Punto de venta", "Ventas rápidas con caja, turnos y cobros.", "shopping-cart"),
            ("Inventario", "Stock por unidades y presentaciones en tiempo real.", "archive-box"),
            ("Facturación SUNAT", "Boletas, facturas y notas electrónicas.", "receipt-percent"),
            ("Reportes", "Ventas, márgenes y cuentas por cobrar.", "chart-pie"),
        ],
        "screenshots": [],
    },
    {
        "code": "beyt-retail",
        "name": "Beyt Retail",
        "description": "Controla inventario, ventas y reposición de todas tus tiendas desde "
        "un solo panel.",
        "tags": "Retail y comercio",
        "accent": "amber",
        "highlights": [
            ("Inventario", "Stock en tiempo real por tienda y almacén.", "archive-box"),
            ("Punto de venta", "Ventas y cierres de caja sincronizados.", "shopping-cart"),
            ("Reposición", "Sugerencias de compra según rotación.", "bell-alert"),
            ("Tablero comercial", "Ventas, márgenes y productos más vendidos.", "chart-pie"),
        ],
        "screenshots": [
            ("panel comercial", "Panel comercial"),
            ("inventario por tienda", "Inventario por tienda"),
            ("reposición automática", "Reposición automática"),
        ],
    },
    {
        "code": "beyt-salud",
        "name": "Beyt Salud",
        "description": "Organiza la agenda, los pacientes y la facturación de tu clínica o "
        "consultorio.",
        "tags": "Clínicas y salud",
        "accent": "emerald",
        "highlights": [
            ("Agenda", "Citas, recordatorios y disponibilidad por profesional.", "calendar-days"),
            ("Pacientes", "Historial y documentos en un solo lugar.", "users"),
            ("Facturación", "Comprobantes y pagos vinculados a cada atención.", "receipt-percent"),
            ("Indicadores", "Ocupación, ausentismo e ingresos por periodo.", "document-chart-bar"),
        ],
        "screenshots": [
            ("agenda de citas", "Agenda de citas"),
            ("ficha del paciente", "Ficha del paciente"),
            ("indicadores de atención", "Indicadores de atención"),
        ],
    },
    {
        "code": "beyt-logistica",
        "name": "Beyt Logística",
        "description": "Planifica rutas, sigue tus entregas y mide el desempeño de tu flota.",
        "tags": "Transporte y logística",
        "accent": "cyan",
        "highlights": [
            ("Flota", "Estado y ubicación de cada unidad.", "truck"),
            ("Rutas", "Planificación de recorridos y paradas.", "map"),
            ("Entregas", "Confirmación y evidencia de cada pedido.", "clipboard-document-check"),
            ("Conductores", "Turnos, asignaciones y desempeño.", "user-group"),
        ],
        "screenshots": [
            ("seguimiento de flota", "Seguimiento de flota"),
            ("planificación de rutas", "Planificación de rutas"),
            ("gestión de conductores", "Gestión de conductores"),
        ],
    },
]


def _product(data: dict[str, Any], order: int) -> Product:
    product = Product(
        code=data["code"],
        name=data["name"],
        tagline=data.get("tagline"),
        description=data["description"],
        tags=data["tags"],
        accent=data["accent"],
        required_tax_id_type=data.get("required_tax_id_type"),
        status=ProductStatus.PUBLISHED,
        sort_order=order,
    )
    product.highlights = [
        ProductHighlight(title=t, description=d, icon=i, sort_order=n)
        for n, (t, d, i) in enumerate(data["highlights"])
    ]
    product.screenshots = [
        ProductScreenshot(
            image_url=f"/images/saas/{data['code']}/screenshot-{n + 1:02d}.webp",
            alt=f"Captura de {data['name']}: {alt}",
            caption=caption,
            sort_order=n,
        )
        for n, (alt, caption) in enumerate(data["screenshots"])
    ]
    return product


def _plans(product: Product) -> list[PlanCreate]:
    descriptions = DESCRIPTIONS.get(product.code, DEFAULT_DESCRIPTIONS)
    return [
        PlanCreate(
            product_id=product.id,
            code=code,
            rank=rank,
            name=name,
            description=descriptions[index],
            trial_days=trial,
            is_featured=featured,
            prices=[
                PriceInput(billing_cycle=c, price=Decimal(p))
                for c, p in zip((M, Q, A), prices, strict=True)
            ],
        )
        for index, (code, name, rank, trial, featured, prices) in enumerate(TIERS)
    ]


async def seed() -> list[str]:
    created = []
    async with get_staff_sessionmaker()() as session, session.begin():
        for order, data in enumerate(PRODUCTS):
            if await session.scalar(select(Product.id).where(Product.code == data["code"])):
                continue
            product = _product(data, order)
            session.add(product)
            await session.flush()
            for plan in _plans(product):
                await create_plan(session, SYSTEM, plan)
            created.append(product.code)
    return created


def main() -> None:
    async def run() -> list[str]:
        try:
            return await seed()
        finally:
            await dispose_engine()

    created = asyncio.run(run())
    print(f"SaaS creados: {', '.join(created) if created else 'ninguno (ya existían)'}.")


if __name__ == "__main__":
    main()
