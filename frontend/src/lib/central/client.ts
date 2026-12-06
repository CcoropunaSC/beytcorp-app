import 'server-only';
import { redirect } from 'next/navigation';
import { centralApiUrl, clientIpHeaders } from './config';
import { CentralError, toCentralError } from './errors';
import { accessToken } from './session';

type Query = Record<string, string | number | boolean | null | undefined>;

export type CentralRequest = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  query?: Query;
  /** JSON, o `FormData` para subir archivos (multipart). */
  body?: unknown;
  /** Clave de idempotencia para operaciones que crean registros (un reintento no duplica). */
  idempotencyKey?: string;
};

function buildUrl(path: string, query?: Query): string {
  const url = new URL(`${centralApiUrl()}${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '')
      url.searchParams.set(key, String(value));
  }
  return url.toString();
}

/**
 * Llamada autenticada a la central desde el servidor de Next, con el token de la cookie
 * httpOnly. Un 401 (sesión vencida o revocada) lleva al ingreso; otros errores se lanzan como
 * `CentralError` con el mensaje de la API.
 */
export async function central<T>(path: string, request: CentralRequest = {}): Promise<T> {
  const token = await accessToken();
  if (!token) redirect('/ingresar');
  const headers: Record<string, string> = {
    ...(await clientIpHeaders()),
    Authorization: `Bearer ${token}`,
  };
  const multipart = request.body instanceof FormData;
  if (request.body !== undefined && !multipart) headers['Content-Type'] = 'application/json';
  if (request.idempotencyKey) headers['Idempotency-Key'] = request.idempotencyKey;
  const response = await fetch(buildUrl(path, request.query), {
    method: request.method ?? 'GET',
    headers,
    body: multipart
      ? (request.body as FormData)
      : request.body === undefined
        ? undefined
        : JSON.stringify(request.body),
    cache: 'no-store',
  });
  if (response.status === 401) redirect('/ingresar?expirada=1');
  if (!response.ok) throw await toCentralError(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/**
 * Llamada sin sesión (login, refresco, catálogo público). `forwardClientIp` envía la IP del
 * navegador (el login la necesita para su bloqueo por IP); solo dentro de una petición de usuario.
 */
export async function centralPublic<T>(
  path: string,
  {
    query,
    forwardClientIp,
    ...init
  }: RequestInit & { query?: Query; forwardClientIp?: boolean } = {},
): Promise<T> {
  const response = await fetch(buildUrl(path, query), {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(forwardClientIp ? await clientIpHeaders() : {}),
      ...(init.headers ?? {}),
    },
  });
  if (!response.ok) throw await toCentralError(response);
  return (await response.json()) as T;
}

export { CentralError };
