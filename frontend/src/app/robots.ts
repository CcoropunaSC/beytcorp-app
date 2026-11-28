import type { MetadataRoute } from 'next';
import { site } from '@/content/site';

export default function robots(): MetadataRoute.Robots {
  return {
    // La zona privada (portal, consola e ingreso) no se indexa.
    rules: { userAgent: '*', allow: '/', disallow: ['/portal', '/admin', '/ingresar', '/cuenta'] },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
