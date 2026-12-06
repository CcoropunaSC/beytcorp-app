/**
 * Textos fijos de las páginas de SaaS. Los SaaS en sí vienen siempre de la central (catálogo
 * público): el sitio nunca muestra soluciones que no estén publicadas desde la consola.
 */
export const saasCopy = {
  eyebrow: 'Soluciones SaaS',
  title: 'Plataformas listas para operar desde el primer día',
  description:
    'Soluciones en la nube listas para usar, sin largos procesos de implementación. Elige la que mejor se adapte a tu negocio y comienza a trabajar.',
  /** Título de los módulos en la tarjeta de `/saas` (destacados). */
  modulesTitle: 'Módulos destacados',
  /** Título de la sección con todos los módulos en el detalle. */
  allModulesTitle: 'Módulos incluidos',
  /** La central respondió sin SaaS publicados. */
  empty: {
    title: 'Muy pronto publicaremos nuestras soluciones',
    description:
      'Estamos preparando las primeras plataformas. Si buscas una solución para tu negocio, escríbenos y te contamos cómo podemos ayudarte.',
  },
  /** La central no respondió. */
  unavailable: {
    title: 'No pudimos cargar las soluciones',
    description: 'Intenta de nuevo en unos minutos. Si el problema continúa, escríbenos.',
  },
  contactLabel: 'Escríbenos',
} as const;
