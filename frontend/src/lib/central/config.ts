import 'server-only';
import { headers } from 'next/headers';

/**
 * URL de la API de la central (solo servidor: el navegador nunca la llama directamente; todo
 * pasa por los Server Components y Server Actions de Next con la sesión en cookies httpOnly).
 */
export function centralApiUrl(): string {
  const url = process.env.CENTRAL_API_URL ?? 'http://localhost:8001';
  return `${url.replace(/\/$/, '')}/api/v1`;
}

/**
 * Encabezados con la IP del navegador para la central. Sin ellos la API vería la IP del servidor
 * de Next: el bloqueo por IP del login se volvería global y la auditoría guardaría esa IP.
 * La central solo acepta `X-Client-IP` si llega con `BFF_SHARED_SECRET` (el mismo valor en ambos
 * lados). Vercel escribe la IP real en `x-real-ip` y `x-forwarded-for` (descarta lo que mande el
 * navegador). Sin secreto o sin IP (desarrollo local) no agrega nada.
 *
 * Solo para peticiones de un usuario (lee los encabezados de la petición en curso): nunca en
 * páginas que se generan al compilar.
 */
export async function clientIpHeaders(): Promise<Record<string, string>> {
  const secret = process.env.BFF_SHARED_SECRET;
  if (!secret) return {};
  const incoming = await headers();
  const ip =
    incoming.get('x-real-ip')?.trim() || incoming.get('x-forwarded-for')?.split(',')[0]?.trim();
  return ip ? { 'X-BFF-Secret': secret, 'X-Client-IP': ip } : {};
}
