"""Crea el primer owner del staff (solo si no existe ese correo).

    poetry run python -m app.seeds.owner --email owner@beytcorp.com --name "Nombre Apellido"

La contraseña se pide por consola (no queda en el historial) y debe cambiarse al ingresar.
"""

import argparse
import asyncio
import getpass

from app.audit import service as audit
from app.audit.service import SYSTEM
from app.core.database import dispose_engine, get_staff_sessionmaker
from app.core.security import hash_password
from app.iam import repository
from app.iam.models import User, UserRole


async def create_owner(email: str, name: str, password: str) -> bool:
    async with get_staff_sessionmaker()() as session, session.begin():
        if await repository.get_by_email(session, email):
            return False
        user = User(
            email=email.lower(),
            full_name=name,
            role=UserRole.OWNER,
            password_hash=await hash_password(password),
            must_change_password=True,
        )
        session.add(user)
        await session.flush()
        await audit.record(
            session,
            SYSTEM,
            action="user.created",
            entity_type="user",
            entity_id=user.id,
            customer_id=None,
            after={"email": user.email, "role": user.role.value},
        )
    return True


def main() -> None:
    parser = argparse.ArgumentParser(description="Crea el primer owner del staff.")
    parser.add_argument("--email", required=True)
    parser.add_argument("--name", required=True)
    args = parser.parse_args()
    password = getpass.getpass("Contraseña temporal (mín. 8): ")
    if len(password) < 8:
        raise SystemExit("La contraseña debe tener al menos 8 caracteres.")

    async def run() -> bool:
        try:
            return await create_owner(args.email, args.name, password)
        finally:
            await dispose_engine()

    created = asyncio.run(run())
    print("Owner creado." if created else "Ya existe un usuario con ese correo.")


if __name__ == "__main__":
    main()
