"""Utilidades para migraciones Alembic."""

from alembic import op
from sqlalchemy.util import await_only


def execute_script(sql: str) -> None:
    """Ejecuta un script SQL con varias sentencias (bloques DO, funciones, triggers).

    asyncpg solo acepta varias sentencias sin parámetros por su conexión nativa; corre dentro de
    la transacción de la migración en curso.
    """
    driver_connection = op.get_bind().connection.driver_connection
    if driver_connection is None:
        raise RuntimeError("La migración requiere una conexión asyncpg activa.")
    await_only(driver_connection.execute(sql))
