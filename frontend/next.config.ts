import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV === 'development';

/** Imágenes subidas a la central (capturas de los SaaS): CDN de R2 o, en desarrollo, la API. */
const imagesUrl = new URL(process.env.CENTRAL_IMAGES_URL ?? 'http://localhost:8001/media');
const imagesPattern = {
  protocol: imagesUrl.protocol.replace(':', '') as 'http' | 'https',
  hostname: imagesUrl.hostname,
  port: imagesUrl.port,
  pathname: `${imagesUrl.pathname.replace(/\/$/, '')}/**`,
};

/**
 * CSP acotada a los orígenes que usa el sitio. `'unsafe-inline'` en scripts es
 * necesario para la hidratación de Next.js en páginas estáticas (sin nonce);
 * Vercel Analytics se sirve desde el mismo dominio en producción.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://va.vercel-scripts.com`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https:${imagesUrl.protocol === 'http:' ? ` ${imagesUrl.origin}` : ''}`,
  "font-src 'self'",
  "connect-src 'self' https://va.vercel-scripts.com https://vitals.vercel-insights.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [imagesPattern],
    // Solo en desarrollo la central corre en localhost (IP local).
    dangerouslyAllowLocalIP: isDev,
  },
  experimental: {
    // Subida de capturas desde la consola (la central acepta hasta 8 MB por imagen).
    serverActions: { bodySizeLimit: '9mb' },
    agentUpgrade: 'security',
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
