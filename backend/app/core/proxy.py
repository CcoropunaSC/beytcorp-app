"""IP real del cliente detrás del BFF de Next.js y de los proxies del proveedor.

El navegador nunca llama directo a la API: el servidor de Next (Server Components y Server
Actions) reenvía cada petición. Sin esta corrección, `request.client.host` sería la IP del
servidor de Next y el bloqueo por IP del login (`LOGIN_MAX_FAILURES_PER_IP`) se volvería global
(los fallos de cualquiera bloquearían a todos); además `iam.login_attempts`,
`iam.user_sessions.ip_address` y `audit.audit_logs.ip_address` guardarían la IP de Next.

Dos mecanismos, ambos reescriben `scope["client"]` para que `ClientInfo.from_raw` y
`Actor.from_request` sigan leyendo `request.client.host` sin lógica duplicada:

1. **BFF con secreto compartido** (`BFF_SHARED_SECRET`). En Vercel las IPs de salida no son fijas,
   así que no se puede confiar en el BFF por su IP. El BFF envía la IP del navegador en
   `X-Client-IP` junto con el secreto en `X-BFF-Secret`; la API solo acepta la IP si el secreto
   coincide (comparación en tiempo constante) y si es una dirección IP válida. Sin secreto válido,
   el encabezado se ignora: un cliente directo no puede falsificar su IP.
2. **Proxies de confianza por IP** (`TRUSTED_PROXIES`), con
   `uvicorn.middleware.proxy_headers.ProxyHeadersMiddleware`: solo si la conexión viene de un
   proxy de confianza (IP o red CIDR) lee `X-Forwarded-For`, y toma la IP más a la derecha que no
   sea un proxy de confianza. Sirve cuando el BFF corre en una red conocida.

Se instalan en la aplicación (no con `--proxy-headers` del servidor) para que la configuración se
valide al arranque y se pueda probar con el cliente ASGI. Por eso el servidor debe ejecutarse sin
su propia corrección (`uvicorn --no-proxy-headers`, o Gunicorn con `--forwarded-allow-ips ""`).
"""

import hmac
from ipaddress import ip_address

from fastapi import FastAPI
from starlette.types import ASGIApp, Receive, Scope, Send
from uvicorn.middleware.proxy_headers import ProxyHeadersMiddleware

BFF_SECRET_HEADER = b"x-bff-secret"
CLIENT_IP_HEADER = b"x-client-ip"


class BffClientIpMiddleware:
    """Toma la IP del navegador de `X-Client-IP` si la petición trae el secreto del BFF."""

    def __init__(self, app: ASGIApp, secret: str) -> None:
        self.app = app
        self._secret = secret.encode()

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] == "http":
            headers = dict(scope["headers"])
            client_ip = self._client_ip(headers)
            if client_ip:
                scope["client"] = (client_ip, 0)
        await self.app(scope, receive, send)

    def _client_ip(self, headers: dict[bytes, bytes]) -> str | None:
        secret = headers.get(BFF_SECRET_HEADER)
        if not secret or not hmac.compare_digest(secret, self._secret):
            return None
        try:
            return str(ip_address(headers.get(CLIENT_IP_HEADER, b"").decode("latin-1").strip()))
        except ValueError:
            return None


def install_proxy_headers(app: FastAPI, trusted_proxies: list[str], bff_secret: str) -> None:
    """Agrega las correcciones de IP configuradas. Debe llamarse al final (middlewares más
    externos) para que todos los demás vean la IP corregida. El del BFF queda por dentro: si
    trae el secreto, su IP prevalece sobre la de `X-Forwarded-For`."""
    if bff_secret:
        app.add_middleware(BffClientIpMiddleware, secret=bff_secret)
    if trusted_proxies:
        app.add_middleware(ProxyHeadersMiddleware, trusted_hosts=list(trusted_proxies))
