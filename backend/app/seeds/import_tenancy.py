"""Registra en la central un tenant que ya existía en un SaaS (antes de la central).

    poetry run python -m app.seeds.import_tenancy import.json

`import.json`:
    {
      "product": "ferrexie", "plan": "pro", "billing_cycle": "monthly",
      "tenant_id": "<id del tenant en el SaaS>",
      "customer": {"tax_id_type": "ruc", "tax_id": "...", "legal_name": "...",
                   "trade_name": "...", "email": "...",
                   "portal_admin": {"email": "...", "full_name": "...",
                                    "temporary_password": "..."}},
      "payment": {"method": "other", "paid_on": "2026-10-26", "comment": "..."}
    }

El periodo empieza el día de la importación (BC-22: no hay fecha de inicio elegible).
El cliente se crea si no existe (por documento). El pago es el del periodo vigente; el monto lo
fija el plan. El SaaS ve la licencia nueva en su próxima consulta.
"""

import asyncio
import json
import sys
from pathlib import Path
from typing import Any

from sqlalchemy import select

from app.audit.service import SYSTEM
from app.catalog.models import Product
from app.commerce import tenancy_service
from app.commerce.models import Plan
from app.commerce.schemas import TenancyCreate
from app.core.database import dispose_engine, get_staff_sessionmaker
from app.customers import service as customer_service
from app.customers.models import Customer
from app.customers.schemas import CustomerCreate
from app.iam.models import User, UserRole
from app.shared.clock import get_clock


async def _customer_id(session: Any, data: dict[str, Any]) -> Any:
    found = await session.scalar(
        select(Customer.id).where(
            Customer.tax_id_type == data["tax_id_type"], Customer.tax_id == data["tax_id"]
        )
    )
    if found:
        return found
    return (await customer_service.create_customer(session, SYSTEM, CustomerCreate(**data))).id


async def run(spec: dict[str, Any]) -> dict[str, Any]:
    clock = get_clock()
    async with get_staff_sessionmaker()() as session, session.begin():
        plan_id = await session.scalar(
            select(Plan.id)
            .join(Product, Product.id == Plan.product_id)
            .where(Product.code == spec["product"], Plan.code == spec["plan"])
        )
        if plan_id is None:
            raise SystemExit(f"No existe el plan {spec['plan']} de {spec['product']}.")
        owner_id = await session.scalar(select(User.id).where(User.role == UserRole.OWNER).limit(1))
        if owner_id is None:
            raise SystemExit("Crea primero un owner (app.seeds.owner).")
        data = TenancyCreate(
            customer_id=await _customer_id(session, spec["customer"]),
            plan_id=plan_id,
            billing_cycle=spec.get("billing_cycle"),
            payment=spec.get("payment"),
        )
        tenancy = await tenancy_service.import_tenancy(
            session, SYSTEM, clock, spec["tenant_id"], data, owner_id
        )
        return tenancy.model_dump(mode="json")


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    spec = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))

    async def go() -> dict[str, Any]:
        try:
            return await run(spec)
        finally:
            await dispose_engine()

    result = asyncio.run(go())
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
