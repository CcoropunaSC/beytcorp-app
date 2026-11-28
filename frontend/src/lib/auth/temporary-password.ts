/**
 * Contraseña temporal para entregar a un usuario (alta o restablecimiento).
 *
 * - Aleatoria criptográfica (`crypto.getRandomValues`), sin sesgo de módulo.
 * - Sin caracteres que se confunden al dictarla o copiarla a mano (0/O, 1/l/I).
 * - Siempre con mayúscula, minúscula y dígito (cumple la política de la central).
 *
 * Se genera en el navegador: la central solo recibe la contraseña para guardar su hash, así nunca
 * queda en texto plano en sus respuestas (ni en las guardadas por idempotencia).
 */

export const TEMPORARY_PASSWORD_LENGTH = 12;

const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER = 'abcdefghijkmnopqrstuvwxyz';
const DIGITS = '23456789';
const ALL = UPPER + LOWER + DIGITS;

/** Índice uniforme en `[0, max)` descartando los valores que sesgarían el módulo. */
function randomIndex(max: number): number {
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  const buffer = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(buffer);
    const value = buffer[0]!;
    if (value < limit) return value % max;
  }
}

function pick(chars: string): string {
  return chars[randomIndex(chars.length)]!;
}

export function generateTemporaryPassword(length = TEMPORARY_PASSWORD_LENGTH): string {
  if (length < 8) throw new Error('La contraseña temporal debe tener al menos 8 caracteres.');
  const chars = [pick(UPPER), pick(LOWER), pick(DIGITS)];
  while (chars.length < length) chars.push(pick(ALL));
  // Fisher-Yates: las clases obligatorias no quedan siempre al inicio.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    [chars[i], chars[j]] = [chars[j]!, chars[i]!];
  }
  return chars.join('');
}
