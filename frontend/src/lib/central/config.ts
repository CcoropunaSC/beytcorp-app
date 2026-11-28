import 'server-only';

/**
 * URL de la API de la central (solo servidor: el navegador nunca la llama directamente; todo
 * pasa por los Server Components y Server Actions de Next con la sesión en cookies httpOnly).
 */
export function centralApiUrl(): string {
  const url = process.env.CENTRAL_API_URL ?? 'http://localhost:8001';
  return `${url.replace(/\/$/, '')}/api/v1`;
}
