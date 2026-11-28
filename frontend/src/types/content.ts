import type { HeroIconComponent } from './hero-icon';
import type { BrandLogo, LinkItem, NavItem, SocialLink } from './navigation';
import type { AccentTone } from './tone';

/*
 * Tipos del contenido de la landing. Viven en `types/` (y no en `content/`) para
 * que las secciones dependan de la forma de los datos y no del módulo que los
 * provee (inversión de dependencias, sección 6.1).
 */

export interface SiteConfig {
  readonly name: string;
  readonly legalName: string;
  readonly url: string;
  readonly title: string;
  readonly description: string;
  readonly tagline: string;
  readonly locale: string;
  /** Logo para fondos claros (datos estructurados). */
  readonly logo: BrandLogo;
  /** Logo para fondos oscuros (navbar y footer). */
  readonly logoOnDark: BrandLogo;
  readonly iconSrc: string;
  readonly cta: LinkItem;
  readonly social: readonly SocialLink[];
  readonly legalLinks: readonly LinkItem[];
}

export interface NavigationContent {
  readonly main: readonly NavItem[];
  /** Acceso destacado en la barra (página de soluciones SaaS). */
  readonly featured: LinkItem;
}

export interface TitleSegment {
  readonly text: string;
  readonly highlight?: boolean;
}

export interface HeroHighlight {
  readonly title: string;
  readonly description: string;
  readonly icon: HeroIconComponent;
}

export interface HeroContent {
  readonly eyebrow: string;
  readonly title: readonly TitleSegment[];
  readonly subtitle: string;
  readonly primaryCta: LinkItem;
  readonly secondaryCta: LinkItem;
  /** Tecnologías que se muestran en la marquesina bajo el hero (solo texto). */
  readonly stack: readonly string[];
  /** Propuestas de valor bajo el hero (sin cifras de clientes ni proyectos). */
  readonly highlights: readonly HeroHighlight[];
}

export interface SectionIntro {
  readonly eyebrow: string;
  readonly title: string;
  readonly description: string;
}

export interface ServiceItem {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly icon: HeroIconComponent;
  readonly tone: AccentTone;
  readonly href: string;
  /** Etiquetas cortas de capacidades. */
  readonly tags: readonly string[];
  /** Servicio protagonista: ocupa todo el ancho de la grilla. */
  readonly featured?: boolean;
}

export interface ServicesContent extends SectionIntro {
  readonly linkLabel: string;
  readonly items: readonly ServiceItem[];
}

export interface SaasFeature {
  readonly title: string;
  readonly description: string;
  readonly icon: HeroIconComponent;
}

export interface SaasScreenshot {
  readonly src: string;
  readonly alt: string;
  readonly caption?: string;
}

/** Tags de una solución (p. ej. rubros a los que está dirigida) y su tono de color. */
export interface SaasSector {
  readonly tags: readonly string[];
  readonly tone: AccentTone;
}

/** Plan público de una solución (viene del catálogo de la central). */
/** Precio de un plan en un ciclo, como texto decimal ("1490.00"). */
export interface SaasPlanPrice {
  readonly cycle: 'monthly' | 'quarterly' | 'semiannual' | 'annual';
  readonly price: string;
  readonly monthlyEquivalent: string;
}

export interface SaasPlanSummary {
  readonly code: string;
  readonly name: string;
  readonly currency: string;
  /** Precio mensual equivalente más bajo entre sus ciclos, como texto decimal ("149.00"). */
  readonly monthlyFrom: string;
  /** Precio por ciclo, de mensual a anual (solo los que vende). */
  readonly prices: readonly SaasPlanPrice[];
  readonly trialDays: number;
  readonly featured: boolean;
  /** Beneficios del plan, una línea de su descripción por beneficio ("10 usuarios"). */
  readonly highlights: readonly string[];
}

export interface SaasSolution {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly sector: SaasSector;
  readonly screenshots: readonly SaasScreenshot[];
  readonly modules: readonly SaasFeature[];
  readonly plans?: readonly SaasPlanSummary[];
  /** `false`: la solución no publica planes ni precios; la landing invita a cotizar. */
  readonly showPlans?: boolean;
}

export interface SaasContent extends SectionIntro {
  /** Título de los módulos en la tarjeta de `/saas` (destacados). */
  readonly modulesTitle: string;
  /** Título de la sección con todos los módulos en el detalle. */
  readonly allModulesTitle: string;
  readonly solutions: readonly SaasSolution[];
  /** Formulario de contacto: a dónde llevan «Lo quiero» y «Cotiza esta solución». */
  readonly contactHref: string;
}

export interface ProcessStep {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly icon: HeroIconComponent;
}

export interface ProcessContent extends SectionIntro {
  readonly steps: readonly ProcessStep[];
}

export interface ValueItem {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly icon: HeroIconComponent;
  readonly tone: AccentTone;
}

export interface AboutContent extends SectionIntro {
  readonly paragraphs: readonly string[];
  readonly values: readonly ValueItem[];
}

export interface FaqItem {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
}

export interface FaqContent extends SectionIntro {
  readonly items: readonly FaqItem[];
}

export interface ContactContent extends SectionIntro {
  /** Cómo se envía el formulario (debajo de la descripción). */
  readonly formNote: string;
  readonly formTitle: string;
  readonly channelsTitle: string;
  readonly whatsappLabel: string;
  readonly whatsappMessage: string;
  readonly emailLabel: string;
}
