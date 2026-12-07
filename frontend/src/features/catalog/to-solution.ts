import type { PublicPlan, PublicProduct } from '@/lib/central/types';
import { ACCENT_TONES, type AccentTone } from '@/types/tone';
import type { PlanBenefit, SaasPlanSummary, SaasSolution } from '@/types/content';
import { iconByName } from './icons';

/** Funciones puras: catálogo público de la central → contenido de la landing. */

function tone(accent: string): AccentTone {
  return (ACCENT_TONES as readonly string[]).includes(accent) ? (accent as AccentTone) : 'primary';
}

/** Separa etiqueta y valor: el primer `: ` (con espacio, para no cortar `9:00` ni `1:1`). */
const BENEFIT_SEPARATOR = ': ';

/** Etiqueta con ayuda entre paréntesis al final, y lo que sigue (vacío o `: valor`). */
const BENEFIT_WITH_HINT = /^([^()]+?)\s*\(([^()]+)\)(.*)$/;

/** `Usuarios: 3` → etiqueta y valor; sin `: `, o con alguna parte vacía, todo es la etiqueta. */
function splitValue(line: string): PlanBenefit {
  const index = line.indexOf(BENEFIT_SEPARATOR);
  const label = line.slice(0, index).trim();
  const value = line.slice(index + BENEFIT_SEPARATOR.length).trim();
  return index > 0 && label && value ? { label, value } : { label: line };
}

/**
 * Un beneficio a partir de su línea: `Usuarios (incluye admin): 3` → etiqueta «Usuarios», ayuda
 * «incluye admin» y valor «3». La ayuda (paréntesis al final de la etiqueta) puede llevar `: `.
 */
export function parseBenefit(line: string): PlanBenefit {
  const match = BENEFIT_WITH_HINT.exec(line);
  const [, label = '', hint = '', rest = ''] = match ?? [];
  if (!match || !hint.trim() || (rest && !rest.startsWith(BENEFIT_SEPARATOR))) {
    return splitValue(line);
  }
  const value = rest.slice(BENEFIT_SEPARATOR.length).trim();
  return { label: label.trim(), hint: hint.trim(), ...(value ? { value } : {}) };
}

/** Beneficios del plan: una línea de su descripción por beneficio (las vacías se omiten). */
export function planHighlights(description: string | null): PlanBenefit[] {
  return (description ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map(parseBenefit);
}

/**
 * Las capturas se suben a R2 desde la consola (https://). Una URL anterior (rutas de ejemplo del
 * sitio o http://localhost de desarrollo) se descarta: si no queda ninguna, la portada usa la
 * ilustración genérica en lugar de una imagen rota o de ejemplo.
 */
export function isServableImage(url: string): boolean {
  return url.startsWith('https://');
}

export function toPlanSummary(plan: PublicPlan): SaasPlanSummary {
  const monthly = plan.prices
    .map((price) => Number(price.monthly_equivalent))
    .reduce((min, value) => Math.min(min, value), Number.POSITIVE_INFINITY);
  return {
    code: plan.code,
    name: plan.name,
    currency: plan.currency,
    monthlyFrom: Number.isFinite(monthly) ? monthly.toFixed(2) : '0.00',
    prices: plan.prices.map((p) => ({
      cycle: p.billing_cycle,
      price: p.price,
      monthlyEquivalent: p.monthly_equivalent,
    })),
    trialDays: plan.trial_days,
    featured: plan.is_featured,
    highlights: planHighlights(plan.description),
  };
}

export function toSolution(product: PublicProduct): SaasSolution {
  return {
    id: product.code,
    name: product.name,
    ...(product.tagline ? { tagline: product.tagline } : {}),
    description: product.description ?? product.tagline ?? '',
    // `?.`: tolera una respuesta en caché anterior a los tags (despliegue o revalidación).
    sector: { tags: product.tags?.length ? product.tags : ['SaaS'], tone: tone(product.accent) },
    screenshots: product.screenshots
      .filter((shot) => isServableImage(shot.image_url))
      .map((shot) => ({
        src: shot.image_url,
        alt: shot.alt,
        ...(shot.caption ? { caption: shot.caption } : {}),
      })),
    modules: product.highlights.map((item) => ({
      title: item.title,
      description: item.description,
      icon: iconByName(item.icon),
    })),
    plans: product.plans.map(toPlanSummary),
    // `?? true`: tolera una respuesta anterior al campo (despliegue o caché).
    showPlans: product.show_plans ?? true,
  };
}
