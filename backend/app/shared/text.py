"""Normalización de textos visibles (funciones puras, sin base de datos)."""

import unicodedata


def normalize_name(value: str) -> str:
    """Sin espacios al inicio ni al final, y uno solo entre palabras (tabs y saltos incluidos)."""
    return " ".join(value.split())


def fold(value: str) -> str:
    """Minúsculas sin tildes ni diéresis (`Ñandú` → `nandu`), como `ref.fold_search`."""
    decomposed = unicodedata.normalize("NFKD", value)
    return "".join(ch for ch in decomposed if not unicodedata.combining(ch)).lower()
