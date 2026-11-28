import { NextResponse, type NextRequest } from 'next/server';

/**
 * Protege el portal (`/portal`) y la consola del staff (`/admin`):
 * - sin sesión, lleva a `/ingresar?next=…`;
 * - si el token de acceso vence en menos de 60 s, lo renueva con el de refresco (rotativo) y
 *   deja las cookies nuevas en la petición (para los Server Components) y en la respuesta;
 * - el staff no entra al portal ni un cliente a la consola (la API lo vuelve a verificar).
 *
 * Las cookies son httpOnly: el JavaScript del navegador nunca ve los tokens.
 */
const ACCESS = 'bc_at';
const REFRESH = 'bc_rt';
const EXPIRES = 'bc_exp';
const ROLE = 'bc_role';
const STAFF_ROLES = new Set(['owner']);
const RENEW_BEFORE_MS = 60_000;

type Tokens = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  refresh_expires_at: string;
  user: { role: string };
};

function apiUrl(): string {
  return `${(process.env.CENTRAL_API_URL ?? 'http://localhost:8001').replace(/\/$/, '')}/api/v1`;
}

function toLogin(request: NextRequest): NextResponse {
  const url = new URL('/ingresar', request.url);
  url.searchParams.set('next', request.nextUrl.pathname);
  const response = NextResponse.redirect(url);
  for (const name of [ACCESS, REFRESH, EXPIRES, ROLE]) response.cookies.delete(name);
  return response;
}

async function refresh(token: string): Promise<Tokens | null> {
  try {
    const response = await fetch(`${apiUrl()}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: token }),
      cache: 'no-store',
    });
    return response.ok ? ((await response.json()) as Tokens) : null;
  } catch {
    return null;
  }
}

function withTokens(request: NextRequest, tokens: Tokens): NextResponse {
  const accessExpires = new Date(Date.now() + tokens.expires_in * 1000);
  const refreshExpires = new Date(tokens.refresh_expires_at);
  const values: [string, string, Date][] = [
    [ACCESS, tokens.access_token, accessExpires],
    [REFRESH, tokens.refresh_token, refreshExpires],
    [EXPIRES, String(accessExpires.getTime()), refreshExpires],
    [ROLE, tokens.user.role, refreshExpires],
  ];
  for (const [name, value] of values) request.cookies.set(name, value);
  const response = NextResponse.next({ request });
  const secure = process.env.NODE_ENV === 'production';
  for (const [name, value, expires] of values) {
    response.cookies.set({
      name,
      value,
      expires,
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: '/',
    });
  }
  return response;
}

function wrongArea(request: NextRequest, role: string | undefined): NextResponse | null {
  if (!role || request.nextUrl.pathname.startsWith('/cuenta')) return null;
  const isStaff = STAFF_ROLES.has(role);
  const path = request.nextUrl.pathname;
  if (path.startsWith('/admin') && !isStaff)
    return NextResponse.redirect(new URL('/portal', request.url));
  if (path.startsWith('/portal') && isStaff)
    return NextResponse.redirect(new URL('/admin', request.url));
  return null;
}

export async function proxy(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH)?.value;
  if (!refreshToken) return toLogin(request);
  const expiresAt = Number(request.cookies.get(EXPIRES)?.value ?? 0);
  if (!request.cookies.get(ACCESS) || expiresAt - Date.now() < RENEW_BEFORE_MS) {
    const tokens = await refresh(refreshToken);
    if (!tokens) return toLogin(request);
    return wrongArea(request, tokens.user.role) ?? withTokens(request, tokens);
  }
  return wrongArea(request, request.cookies.get(ROLE)?.value) ?? NextResponse.next();
}

export const config = {
  matcher: ['/portal/:path*', '/admin/:path*', '/cuenta/:path*'],
};
