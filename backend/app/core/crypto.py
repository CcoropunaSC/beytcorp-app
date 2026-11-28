"""Cifrado de secretos en la aplicación con AES-256-GCM.

Hoy ningún dato lo usa (los webhooks se retiraron en la migración 0013); se conserva para guardar
secretos futuros, p. ej. las credenciales de una pasarela de pagos.

Uso:

    cipher = get_cipher()
    blob = cipher.encrypt(b"secreto", aad=associated_data(product_id, "webhook_secret"))
    version = cipher.current_version            # se guarda junto al valor cifrado
    cipher.decrypt(blob, version=version, aad=associated_data(product_id, "webhook_secret"))

- Cada valor lleva un nonce aleatorio de 96 bits: `blob = nonce (12 bytes) || cifrado || tag`.
- Los datos asociados (`aad`) atan el valor a su dueño (SaaS o evento) y a su campo: un valor
  copiado a otra fila o a otra columna no se descifra.
- La clave maestra sale de la configuración (`CREDENTIALS_ENCRYPTION_KEY`), nunca de la base.
  Su versión se guarda con el dato (`encryption_key_version`).

Rotación: se genera una clave nueva, la vigente pasa a `CREDENTIALS_ENCRYPTION_PREVIOUS_KEYS`
con su versión y la nueva queda en `CREDENTIALS_ENCRYPTION_KEY` con la versión siguiente. Las
filas antiguas se siguen descifrando con su versión y se vuelven a cifrar con la vigente cuando
se escriben. Cuando ninguna fila use una versión, esa
clave se retira de la configuración.

Ni las claves ni los textos planos se registran en logs ni en mensajes de error.
"""

import os
from collections.abc import Mapping
from functools import lru_cache
from uuid import UUID

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

from app.core.config import get_settings

NONCE_BYTES = 12
TAG_BYTES = 16
KEY_BYTES = 32


class DecryptionError(Exception):
    """El valor no se pudo descifrar: clave equivocada, versión desconocida o dato alterado."""


def associated_data(owner_id: UUID, field: str) -> bytes:
    """Datos asociados de un secreto: id de su dueño y nombre del campo."""
    return f"beytcorp:{owner_id}:{field}".encode()


class CredentialCipher:
    """Llavero de claves AES-256 por versión. Cifra siempre con la vigente."""

    def __init__(self, keys: Mapping[int, bytes], current_version: int) -> None:
        if current_version not in keys:
            raise ValueError("La versión vigente no tiene clave")
        if any(len(key) != KEY_BYTES for key in keys.values()):
            raise ValueError("Las claves deben tener 32 bytes")
        self._keys = {version: AESGCM(key) for version, key in keys.items()}
        self.current_version = current_version

    def encrypt(self, plaintext: bytes, *, aad: bytes) -> bytes:
        nonce = os.urandom(NONCE_BYTES)
        return nonce + self._keys[self.current_version].encrypt(nonce, plaintext, aad)

    def decrypt(self, blob: bytes, *, version: int, aad: bytes) -> bytes:
        key = self._keys.get(version)
        if key is None or len(blob) < NONCE_BYTES + TAG_BYTES:
            raise DecryptionError("No se pudo descifrar el valor")
        try:
            return key.decrypt(blob[:NONCE_BYTES], blob[NONCE_BYTES:], aad)
        except InvalidTag as exc:
            raise DecryptionError("No se pudo descifrar el valor") from exc

    def reencrypt(self, blob: bytes, *, version: int, aad: bytes) -> bytes:
        """Descifra con su versión y vuelve a cifrar con la vigente (rotación)."""
        return self.encrypt(self.decrypt(blob, version=version, aad=aad), aad=aad)


@lru_cache
def get_cipher() -> CredentialCipher:
    settings = get_settings()
    return CredentialCipher(settings.encryption_keys(), settings.CREDENTIALS_ENCRYPTION_KEY_VERSION)
