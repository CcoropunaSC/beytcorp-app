"""IP real del cliente detrás del BFF de Next.js.

El navegador nunca llama directo a la API: el servidor de Next (Server Actions y proxy
`/api/v1/*`) reenvía cada petición y agrega `X-Forwarded-For` con la IP del navegador. Sin esta
corrección, `request.client.host` sería la IP del servidor de Next y el bloqueo por IP del login
(`LOGIN_MAX_FAILURES_PER_IP`) se volvería global; además `iam.login_attempts`,
`iam.user_sessions.ip_address` y `audit.audit_logs.ip_address` guardarían la IP de Next.

Decisión: se usa `uvicorn.middleware.proxy_headers.ProxyHeadersMiddleware` (ya viene con
uvicorn) en lugar de un middleware propio, porque ya hace exactamente lo necesario y está
probado por uvicorn:

- Solo si la conexión viene de un proxy de confianza (IP o red CIDR) lee `X-Forwarded-For`;
  si no, el encabezado se ignora y un cliente directo no puede falsificar su IP.
- Con varios saltos (o varios encabezados) toma la IP más a la derecha que no sea un proxy de
  confianza: las de la izquierda las escribe el cliente y no son fiables.
- Reescribe `scope["client"]`, así `ClientInfo.from_raw` y `Actor.from_request` siguen
  leyendo `request.client.host` sin lógica duplicada.

Se instala en la aplicación (no con `--proxy-headers` del servidor) para que la lista de
confianza sea configuración validada al arranque (`TRUSTED_PROXIES`) y se pueda probar con el
cliente ASGI. Por eso el servidor debe ejecutarse sin su propia corrección
(`uvicorn --no-proxy-headers`, o Gunicorn con `--forwarded-allow-ips ""`); ver README.
"""

from fastapi import FastAPI
from uvicorn.middleware.proxy_headers import ProxyHeadersMiddleware


def install_proxy_headers(app: FastAPI, trusted_proxies: list[str]) -> None:
    """Agrega la corrección de IP si hay proxies de confianza. Debe ser el middleware más
    externo (agregarse al final) para que todos los demás vean la IP corregida."""
    if trusted_proxies:
        app.add_middleware(ProxyHeadersMiddleware, trusted_hosts=list(trusted_proxies))
