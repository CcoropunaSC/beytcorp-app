import 'server-only';
import { cookies } from 'next/headers';
import { FLASH_COOKIE } from '@/lib/flash-cookie';

/**
 * Deja un aviso para la página a la que redirige la acción (un `redirect` no devuelve estado al
 * formulario). La lee el navegador una vez y la borra; no lleva datos sensibles.
 */
export async function flash(message: string): Promise<void> {
  // Sin `encodeURIComponent`: Next ya codifica el valor de la cookie (codificarlo aquí lo duplica).
  (await cookies()).set(FLASH_COOKIE, message, {
    path: '/',
    maxAge: 30,
    sameSite: 'lax',
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
  });
}
