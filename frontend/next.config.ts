import type { NextConfig } from 'next';
import { deployEnvProblems } from './src/lib/deploy-env';

const isDev = process.env.NODE_ENV === 'development';

// En Vercel (producción y previews) falta de configuración = build fallido, no un sitio con datos
// de ejemplo o sin conexión a la central.
if (process.env.VERCEL === '1') {
  const problems = deployEnvProblems(process.env);
  if (problems.length > 0) {
    throw new Error(`Variables de entorno de Vercel incompletas:\n- ${problems.join('\n- ')}`);
  }
}

/**
 * Capturas de los SaaS subidas a la central: viven en el bucket público de Cloudflare R2. Next.js
 * solo optimiza imágenes de ese origen. Sin la variable (desarrollo sin R2) no hay ninguno.
 */
const imagesUrl = process.env.CENTRAL_IMAGES_URL ? new URL(process.env.CENTRAL_IMAGES_URL) : null;
const imagesPatterns = imagesUrl
  ? [
      {
        protocol: 'https' as const,
        hostname: imagesUrl.hostname,
        port: imagesUrl.port,
        pathname: `${imagesUrl.pathname.replace(/\/$/, '')}/**`,
      },
    ]
  : [];

/**
 * CSP acotada a los orígenes que usa el sitio. `'unsafe-inline'` en scripts es
 * necesario para la hidratación de Next.js en páginas estáticas (sin nonce);
 * Vercel Analytics se sirve desde el mismo dominio en producción.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://va.vercel-scripts.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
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
    remotePatterns: imagesPatterns,
  },
  experimental: {
    // Subida de capturas desde la consola: hasta 4 MB por imagen (la consola reduce las más
    // pesadas). Vercel corta los cuerpos de más de 4,5 MB, así que no se puede subir este límite.
    serverActions: { bodySizeLimit: '4.5mb' },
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
