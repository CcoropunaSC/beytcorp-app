import { SITE_URL } from '@/lib/constants';
import type { SiteConfig } from '@/types/content';

export const site: SiteConfig = {
  name: 'Beytcorp',
  // Nombre comercial hasta que la razón social sea oficial.
  legalName: 'Beytcorp',
  url: SITE_URL,
  title: 'Beytcorp | Software a medida y soluciones SaaS',
  description:
    'Desarrollo de software a medida y soluciones SaaS listas para usar. Además, análisis de datos, tableros en Power BI y automatización de procesos.',
  tagline:
    'Software a medida y plataformas SaaS para empresas que quieren crecer, con datos y automatización de respaldo.',
  locale: 'es_PE',
  // Isotipo oficial (ciervo azul). logo-dark.png (lavanda) queda reservado.
  logo: {
    src: '/brand/logo-light.png',
    alt: 'Beytcorp',
    width: 292,
    height: 474,
    wordmark: 'Beytcorp',
  },
  logoOnDark: {
    src: '/brand/logo-light.png',
    alt: 'Beytcorp',
    width: 292,
    height: 474,
    wordmark: 'Beytcorp',
  },
  iconSrc: '/brand/icon.png',
  // Sin perfiles oficiales todavía: el footer solo muestra redes si hay entradas.
  social: [],
  legalLinks: [
    { label: 'Política de privacidad', href: '/privacidad' },
    { label: 'Términos y condiciones', href: '/terminos' },
    { label: 'Política de suscripciones', href: '/politica-de-suscripciones' },
  ],
};
