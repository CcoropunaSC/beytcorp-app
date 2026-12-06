import type { SaasScreenshot } from '@/types/content';

/** Ilustración genérica de un panel (paleta del sitio, sin texto) para los SaaS sin capturas. */
export const GENERIC_COVER_SRC = '/images/saas/generic-cover.webp';

/**
 * Capturas que muestra la portada de un SaaS: las cargadas o, si no tiene, la ilustración
 * genérica, para que la página nunca quede con un espacio vacío.
 */
export function coverScreenshots(
  name: string,
  screenshots: readonly SaasScreenshot[],
): readonly SaasScreenshot[] {
  if (screenshots.length > 0) return screenshots;
  return [{ src: GENERIC_COVER_SRC, alt: `Ilustración de un panel de ${name}` }];
}
