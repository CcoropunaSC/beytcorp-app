/**
 * Variables que todo despliegue en Vercel debe tener. En local tienen valores por defecto
 * (localhost y datos de ejemplo); en Vercel, si faltan, el sitio publicaría un contacto falso y no
 * llegaría a la central sin avisar. Por eso `next.config.ts` hace fallar el build.
 */
export const REQUIRED_ON_VERCEL = [
  'NEXT_PUBLIC_CONTACT_EMAIL',
  'NEXT_PUBLIC_WHATSAPP_NUMBER',
  'CENTRAL_API_URL',
  'BFF_SHARED_SECRET',
] as const;

/** Con https:// si están. CENTRAL_IMAGES_URL es opcional: sin R2 la landing usa la portada genérica. */
const HTTPS_ONLY = ['CENTRAL_API_URL', 'CENTRAL_IMAGES_URL'] as const;
const MIN_SECRET_LENGTH = 32;

/**
 * Problemas de configuración de un despliegue (lista vacía si está completo).
 * @param source Variables de entorno (por defecto, las de `process.env`).
 */
export function deployEnvProblems(source: Record<string, string | undefined>): string[] {
  const value = (name: string) => source[name]?.trim() ?? '';
  const problems = REQUIRED_ON_VERCEL.filter((name) => !value(name)).map(
    (name) => `${name}: falta (ver frontend/.env.example)`,
  );
  for (const name of HTTPS_ONLY) {
    if (value(name) && !value(name).startsWith('https://'))
      problems.push(`${name}: debe empezar con https://`);
  }
  const secret = value('BFF_SHARED_SECRET');
  if (secret && secret.length < MIN_SECRET_LENGTH)
    problems.push(`BFF_SHARED_SECRET: debe tener al menos ${MIN_SECRET_LENGTH} caracteres`);
  return problems;
}
