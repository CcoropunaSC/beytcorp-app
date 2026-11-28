"""Validaciones de formato que repiten en la API las funciones de la base, para dar un mensaje
útil antes de llegar al CHECK de `.claude/db/schema.sql`."""

import re

_RUC_RE = re.compile(r"^(10|15|16|17|20)[0-9]{9}$")
_RUC_WEIGHTS = (5, 4, 3, 2, 7, 6, 5, 4, 3, 2)


def is_valid_ruc(ruc: str) -> bool:
    """BC-01: prefijo válido y dígito verificador módulo 11. Igual que `ref.is_valid_ruc`."""
    if not _RUC_RE.match(ruc):
        return False
    total = sum(int(digit) * weight for digit, weight in zip(ruc[:10], _RUC_WEIGHTS, strict=True))
    check = 11 - total % 11
    check = {10: 0, 11: 1}.get(check, check)
    return check == int(ruc[10])


def escape_like(text: str) -> str:
    """Escapa comodines para usar texto del usuario en LIKE/ILIKE con `escape='\\\\'`."""
    return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


DNI_RE = re.compile(r"^[0-9]{8}$")
FOREIGN_ID_RE = re.compile(r"^[A-Za-z0-9-]{4,20}$")

PHONE_RE = re.compile(r"^9[0-9]{8}$")


def normalize_phone(value: str) -> str:
    """Celular peruano: 9 dígitos que empiezan con 9 (se ignoran espacios, guiones y +51)."""
    digits = re.sub(r"[\s-]", "", value)
    if digits.startswith("+51"):
        digits = digits[3:]
    if not PHONE_RE.match(digits):
        raise ValueError("El teléfono debe tener 9 dígitos y empezar con 9")
    return digits
