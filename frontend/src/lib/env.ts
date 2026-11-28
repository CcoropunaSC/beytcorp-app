import { z } from 'zod';

const envSchema = z.object({
  NEXT_PUBLIC_CONTACT_EMAIL: z.email().default('contacto@ejemplo.com'),
  NEXT_PUBLIC_WHATSAPP_NUMBER: z
    .string()
    .regex(/^\d{8,15}$/, 'Formato internacional sin signos, por ejemplo 51999999999')
    .default('51999999999'),
});

export type PublicEnv = z.infer<typeof envSchema>;

/**
 * Valida las variables públicas de entorno.
 * @param source Objeto con las variables (por defecto, las de `process.env`).
 * @returns Variables tipadas; lanza un error descriptivo si alguna es inválida.
 */
export function parsePublicEnv(source: Record<string, string | undefined>): PublicEnv {
  const result = envSchema.safeParse(source);
  if (result.success) return result.data;
  throw new Error(`Variables de entorno inválidas:\n${z.prettifyError(result.error)}`);
}

// Next.js solo inlinea `NEXT_PUBLIC_*` cuando se leen de forma literal.
export const env = parsePublicEnv({
  NEXT_PUBLIC_CONTACT_EMAIL: process.env.NEXT_PUBLIC_CONTACT_EMAIL || undefined,
  NEXT_PUBLIC_WHATSAPP_NUMBER: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || undefined,
});
