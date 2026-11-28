import { z } from 'zod';
import type { HeroIconComponent } from '@/types/hero-icon';
import { ACCENT_TONES } from '@/types/tone';

/*
 * Esquemas Zod del contenido de `src/content/`. Se ejecutan en las pruebas para
 * garantizar que ningún dato mal formado rompa la página.
 */

/** Heroicons exporta componentes `forwardRef`: objetos con función `render`. */
const iconSchema = z.custom<HeroIconComponent>(
  (value) =>
    typeof value === 'function' ||
    (typeof value === 'object' && value !== null && 'render' in value),
  'Debe ser un icono de Heroicons',
);

const text = z.string().trim().min(1);
const href = z.string().regex(/^(\/|#|https:\/\/|mailto:)/, 'Enlace interno, ancla o https');
const imageSrc = z.string().regex(/^\/(brand|images)\/.+\.(png|webp|avif)$/);
const link = z.object({ label: text, href });
const intro = { eyebrow: text, title: text, description: text };
const tone = z.enum(ACCENT_TONES);

const logo = z.object({
  src: imageSrc,
  alt: text,
  width: z.number().int(),
  height: z.number().int(),
  wordmark: text.optional(),
});

export const siteSchema = z.object({
  name: text,
  legalName: text,
  url: z.url(),
  title: text.max(70),
  description: text.max(200),
  tagline: text,
  locale: z.string().regex(/^[a-z]{2}_[A-Z]{2}$/),
  logo,
  logoOnDark: logo,
  iconSrc: imageSrc,
  cta: link,
  social: z.array(link.extend({ href: z.url(), icon: iconSchema })),
  legalLinks: z.array(link),
});

export const navigationSchema = z.object({
  main: z.array(link.extend({ sectionId: text })).min(1),
  featured: link,
});

export const heroSchema = z.object({
  eyebrow: text,
  title: z.array(z.object({ text, highlight: z.boolean().optional() })).min(1),
  subtitle: text,
  primaryCta: link,
  secondaryCta: link,
  stack: z.array(text).min(4),
  highlights: z.array(z.object({ title: text, description: text, icon: iconSchema })).length(4),
});

const iconItem = z.object({ title: text, description: text, icon: iconSchema });

export const servicesSchema = z.object({
  ...intro,
  linkLabel: text,
  items: z
    .array(
      iconItem.extend({
        id: text,
        tone,
        href,
        featured: z.boolean().optional(),
        tags: z.array(text.max(28)).min(1).max(4),
      }),
    )
    .length(4),
});

const screenshot = z.object({ src: imageSrc, alt: text, caption: text.optional() });

export const saasSchema = z.object({
  ...intro,
  modulesTitle: text,
  allModulesTitle: text,
  solutions: z
    .array(
      z.object({
        id: text,
        name: text,
        description: text,
        sector: z.object({ tags: z.array(text.max(30)).min(1).max(8), tone }),
        screenshots: z.array(screenshot).min(1).max(6),
        modules: z.array(iconItem).min(2).max(8),
      }),
    )
    .min(1),
  contactHref: text,
});

export const processSchema = z.object({
  ...intro,
  steps: z.array(iconItem.extend({ id: text })).length(5),
});

export const aboutSchema = z.object({
  ...intro,
  paragraphs: z.array(text).min(1),
  values: z.array(iconItem.extend({ id: text, tone })).length(3),
});

export const faqSchema = z.object({
  ...intro,
  items: z.array(z.object({ id: text, question: text, answer: text })).min(5),
});

export const contactSchema = z.object({
  ...intro,
  formNote: text,
  formTitle: text,
  channelsTitle: text,
  whatsappLabel: text,
  whatsappMessage: text,
  emailLabel: text,
});
