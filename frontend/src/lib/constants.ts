/** URL canónica del sitio (sección 7.0). */
export const SITE_URL = 'https://beytcorp.com';

/** Desplazamiento a partir del cual la navbar pasa a vidrio. */
export const SCROLL_THRESHOLD_PX = 16;

/** Identificadores de ancla de cada sección de la landing. */
export const SECTION_IDS = {
  hero: 'inicio',
  services: 'servicios',
  process: 'proceso',
  about: 'nosotros',
  faq: 'preguntas-frecuentes',
  contact: 'contacto',
} as const;

/** Páginas propias del sitio fuera de la landing. */
export const ROUTES = {
  saas: '/saas',
  portal: '/ingresar',
} as const;

export type SectionId = (typeof SECTION_IDS)[keyof typeof SECTION_IDS];

/** Id del contenido principal, destino del enlace "Saltar al contenido". */
export const MAIN_CONTENT_ID = 'contenido';

/**
 * Colores de marca para contextos que no pueden leer CSS (imagen Open Graph y
 * `themeColor`). Deben reflejar los tokens de `globals.css`.
 */
export const BRAND_COLORS = {
  carbon950: '#050608',
  carbon900: '#08090C',
  carbon800: '#11141A',
  primary500: '#1F66FF',
  primary400: '#4D8AFF',
  accentSky: '#3AA6FF',
  white: '#F5F7FA',
  body: '#A3ABBA',
} as const;
