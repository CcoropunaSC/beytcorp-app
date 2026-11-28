import type { MetadataRoute } from 'next';
import { saas } from '@/content/saas';
import { site } from '@/content/site';
import { getPublicCatalog } from '@/lib/central/catalog';
import { ROUTES } from '@/lib/constants';

/** Se arma en cada pedido: incluye la página de cada SaaS publicado en la central. */
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const catalog = await getPublicCatalog();
  const codes = catalog?.length ? catalog.map((p) => p.code) : saas.solutions.map((s) => s.id);
  return [
    { url: site.url, changeFrequency: 'monthly', priority: 1 },
    { url: `${site.url}${ROUTES.saas}`, changeFrequency: 'weekly', priority: 0.9 },
    ...codes.map((code) => ({
      url: `${site.url}${ROUTES.saas}/${code}`,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    { url: `${site.url}/politica-de-suscripciones`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${site.url}/privacidad`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${site.url}/terminos`, changeFrequency: 'yearly', priority: 0.3 },
  ];
}
