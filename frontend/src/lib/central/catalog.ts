import 'server-only';
import { CentralError, centralPublic } from './client';
import type { PublicProduct } from './types';

/**
 * Catálogo público de SaaS para la landing, leído en cada visita: un cambio en la consola
 * (datos, contenido, planes o precios) se ve al instante. La caché por tiempo o por
 * tag de Next dejaba la página con datos viejos. Si la central no responde (o en un build sin
 * API), devuelve `null` y la landing usa su contenido local.
 */
export async function getPublicCatalog(): Promise<PublicProduct[] | null> {
  try {
    return await centralPublic<PublicProduct[]>('/public/products', {
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    });
  } catch {
    return null;
  }
}

/**
 * Un SaaS publicado del catálogo (página `/saas/<código>`), leído en cada visita. `undefined` si
 * la central responde que no existe (o no está publicado); `null` si no responde (la página usa
 * el contenido local).
 */
export async function getPublicProduct(code: string): Promise<PublicProduct | null | undefined> {
  try {
    return await centralPublic<PublicProduct>(`/public/products/${encodeURIComponent(code)}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    });
  } catch (error) {
    if (error instanceof CentralError && error.status === 404) return undefined;
    return null;
  }
}
