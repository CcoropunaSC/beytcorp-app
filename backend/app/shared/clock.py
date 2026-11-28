"""Reloj inyectable: instantes en UTC y "hoy" del negocio (America/Lima).

Nunca usar `datetime.now()` sin zona ni `datetime.utcnow()`. En pruebas se sustituye la
dependencia `get_clock` por un reloj fijo.
"""

from datetime import UTC, date, datetime
from zoneinfo import ZoneInfo

from app.core.config import get_settings


class Clock:
    def __init__(self, timezone: str) -> None:
        self.timezone = ZoneInfo(timezone)

    def now(self) -> datetime:
        """Instante actual en UTC, para columnas TIMESTAMPTZ."""
        return datetime.now(UTC)

    def today(self) -> date:
        """Fecha de calendario del negocio (America/Lima), para columnas DATE."""
        return self.now().astimezone(self.timezone).date()


class FixedClock(Clock):
    def __init__(self, instant: datetime, timezone: str = "America/Lima") -> None:
        if instant.tzinfo is None:
            raise ValueError("FixedClock requiere un datetime con zona horaria")
        super().__init__(timezone)
        self._instant = instant.astimezone(UTC)

    def now(self) -> datetime:
        return self._instant


def get_clock() -> Clock:
    return Clock(get_settings().APP_TIMEZONE)
