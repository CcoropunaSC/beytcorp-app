import type { FaqItem, SaasSolution, ServiceItem, SiteConfig } from '@/types/content';

type JsonLdObject = Record<string, unknown>;

/**
 * JSON-LD `Organization` a partir de la configuración del sitio.
 * @param site Configuración de marca.
 * @param email Correo de contacto público.
 * @returns Objeto schema.org listo para serializar.
 */
export function buildOrganizationJsonLd(site: SiteConfig, email: string): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${site.url}/#organization`,
    name: site.name,
    legalName: site.legalName,
    url: site.url,
    logo: new URL(site.logo.src, site.url).toString(),
    description: site.description,
    email,
    sameAs: site.social.map((link) => link.href),
  };
}

/**
 * JSON-LD con una entrada `Service` por servicio, emitidos por la organización.
 * @param services Servicios de la landing.
 * @param site Configuración de marca (proveedor del servicio).
 * @returns Objeto `ItemList` de servicios.
 */
export function buildServicesJsonLd(
  services: readonly ServiceItem[],
  site: SiteConfig,
): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: services.map((service, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Service',
        name: service.title,
        description: service.description,
        provider: { '@id': `${site.url}/#organization` },
        areaServed: 'PE',
      },
    })),
  };
}

/**
 * JSON-LD `FAQPage` generado desde las mismas preguntas que muestra la página.
 * @param items Preguntas y respuestas.
 * @returns Objeto `FAQPage`.
 */
export function buildFaqJsonLd(items: readonly FaqItem[]): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };
}

/**
 * JSON-LD `SoftwareApplication` de un SaaS, con sus planes como ofertas (si se publican).
 * @param solution Solución SaaS tal como la muestra su página.
 * @param url URL absoluta de la página del SaaS.
 * @param site Configuración de marca (proveedor).
 * @returns Objeto schema.org listo para serializar.
 */
export function buildSoftwareJsonLd(
  solution: SaasSolution,
  url: string,
  site: SiteConfig,
): JsonLdObject {
  const prices = (solution.showPlans === false ? [] : (solution.plans ?? [])).flatMap((plan) =>
    plan.prices.map((p) => ({ price: Number(p.monthlyEquivalent), currency: plan.currency })),
  );
  const currency = prices[0]?.currency;
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: solution.name,
    description: solution.description,
    url,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    publisher: { '@id': `${site.url}/#organization` },
    ...(prices.length > 0 && currency
      ? {
          offers: {
            '@type': 'AggregateOffer',
            priceCurrency: currency,
            lowPrice: Math.min(...prices.map((p) => p.price)).toFixed(2),
            highPrice: Math.max(...prices.map((p) => p.price)).toFixed(2),
            offerCount: solution.plans?.length ?? 0,
          },
        }
      : {}),
  };
}

/**
 * Serializa JSON-LD escapando `<` para que el contenido no pueda cerrar el `<script>`.
 * @param data Objeto o lista de objetos JSON-LD.
 * @returns Cadena segura para insertar en `<script type="application/ld+json">`.
 */
export function serializeJsonLd(data: JsonLdObject | readonly JsonLdObject[]): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
