/** Cookie de un solo uso con el aviso de una acción que redirige (lo muestra `AppToaster`). */
export const FLASH_COOKIE = 'bc_flash';

/** Aviso guardado en `document.cookie` (Next lo codificó una vez al escribirlo), o `null`. */
export function readFlash(cookieHeader: string): string | null {
  const entry = cookieHeader.split('; ').find((c) => c.startsWith(`${FLASH_COOKIE}=`));
  if (!entry) return null;
  const raw = entry.slice(FLASH_COOKIE.length + 1);
  try {
    return decodeURIComponent(raw) || null;
  } catch {
    return raw || null; // valor mal formado: se muestra tal cual antes que perder el aviso
  }
}
