import 'server-only';
import { cookies } from 'next/headers';
import type { TokenResponse } from './types';

/**
 * Sesión del portal y del staff en cookies httpOnly (los tokens nunca llegan al JavaScript del
 * navegador). El token de acceso dura 15 minutos; `proxy.ts` lo renueva con el de refresco antes
 * de que venza. `SameSite=Lax` + Server Actions (que verifican el origen) cubren CSRF.
 */
export const ACCESS_COOKIE = 'bc_at';
export const REFRESH_COOKIE = 'bc_rt';
export const EXPIRES_COOKIE = 'bc_exp';
export const ROLE_COOKIE = 'bc_role';

const secure = process.env.NODE_ENV === 'production';

export function sessionCookies(tokens: TokenResponse, now = Date.now()) {
  const accessExpires = new Date(now + tokens.expires_in * 1000);
  const refreshExpires = new Date(tokens.refresh_expires_at);
  const base = { httpOnly: true, secure, sameSite: 'lax' as const, path: '/' };
  return [
    { name: ACCESS_COOKIE, value: tokens.access_token, ...base, expires: accessExpires },
    { name: REFRESH_COOKIE, value: tokens.refresh_token, ...base, expires: refreshExpires },
    {
      name: EXPIRES_COOKIE,
      value: String(accessExpires.getTime()),
      ...base,
      expires: refreshExpires,
    },
    { name: ROLE_COOKIE, value: tokens.user.role, ...base, expires: refreshExpires },
  ];
}

export async function saveSession(tokens: TokenResponse): Promise<void> {
  const store = await cookies();
  for (const cookie of sessionCookies(tokens)) store.set(cookie);
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE, EXPIRES_COOKIE, ROLE_COOKIE]) {
    store.delete(name);
  }
}

export async function accessToken(): Promise<string | null> {
  return (await cookies()).get(ACCESS_COOKIE)?.value ?? null;
}
