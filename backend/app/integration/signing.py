"""API keys de los SaaS: se generan al azar y la central guarda solo su SHA-256."""

import hashlib
import secrets


def new_api_key() -> str:
    return "bk_" + secrets.token_urlsafe(32)


def hash_api_key(api_key: str) -> str:
    """SHA-256 en hexadecimal: la clave ya tiene 256 bits al azar, basta un hash rápido."""
    return hashlib.sha256(api_key.encode()).hexdigest()
