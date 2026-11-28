/**
 * Precios de los planes (funciones puras): calculadora con descuentos por ciclo, ahorro frente al
 * pago mensual y el orden comercial (BC-08) que la central exige al guardar: un plan de mayor
 * orden cuesta más, en cada ciclo que venden ambos, que el inmediato inferior, y menos que el
 * inmediato superior. Así la consola avisa mientras se completa el formulario.
 */
import type { BillingCycle, PlanResponse } from '@/lib/central/types';

export const CYCLES: readonly BillingCycle[] = ['monthly', 'quarterly', 'semiannual', 'annual'];

export const CYCLE_MONTHS: Record<BillingCycle, number> = {
  monthly: 1,
  quarterly: 3,
  semiannual: 6,
  annual: 12,
};

/** Descuentos habituales en SaaS por pagar por adelantado (anual ≈ 2 meses gratis). */
export const STANDARD_DISCOUNTS: Record<BillingCycle, number> = {
  monthly: 0,
  quarterly: 5,
  semiannual: 10,
  annual: 17,
};

export type Prices = Partial<Record<BillingCycle, number>>;

/** Precio de un ciclo con su descuento, redondeado a soles enteros (precios fáciles de leer). */
export function suggestedPrice(monthly: number, cycle: BillingCycle, discountPct: number): number {
  const full = monthly * CYCLE_MONTHS[cycle];
  return Math.max(1, Math.round(full * (1 - discountPct / 100)));
}

/** Texto del formulario → número; vacío o inválido = no se vende en ese ciclo. */
export function parsePrices(values: Partial<Record<BillingCycle, string>>): Prices {
  const prices: Prices = {};
  for (const cycle of CYCLES) {
    const text = values[cycle]?.trim() ?? '';
    if (/^\d{1,10}(\.\d{1,2})?$/.test(text) && Number(text) > 0) prices[cycle] = Number(text);
  }
  return prices;
}

export type CycleSaving = {
  cycle: BillingCycle;
  price: number;
  monthlyEquivalent: number;
  /** Ahorro frente a pagar el ciclo base (el mensual, o el más corto que se venda) mes a mes. */
  saving: number;
  savingPct: number;
};

export function savings(prices: Prices): CycleSaving[] {
  const base = CYCLES.find((cycle) => prices[cycle] !== undefined);
  if (!base) return [];
  const perMonth = prices[base]! / CYCLE_MONTHS[base];
  return CYCLES.filter((cycle) => prices[cycle] !== undefined).map((cycle) => {
    const price = prices[cycle]!;
    const full = perMonth * CYCLE_MONTHS[cycle];
    const saving = Math.max(0, round2(full - price));
    return {
      cycle,
      price,
      monthlyEquivalent: round2(price / CYCLE_MONTHS[cycle]),
      saving,
      savingPct: full > 0 ? Math.round((saving / full) * 100) : 0,
    };
  });
}

export type Neighbor = { name: string; price: number };

/** Rango permitido por el orden comercial en un ciclo: mayor que `min`, menor que `max`. */
export type CycleRange = { min: Neighbor | null; max: Neighbor | null };

/** Planes de rank inmediato inferior y superior (sin contar el plan que se edita). */
export function neighbors(
  plans: readonly PlanResponse[],
  rank: number,
  excludeId?: string,
): { lower: PlanResponse | null; upper: PlanResponse | null } {
  const others = plans.filter((plan) => plan.id !== excludeId);
  const lower = others
    .filter((plan) => plan.rank < rank)
    .reduce<PlanResponse | null>(
      (best, plan) => (!best || plan.rank > best.rank ? plan : best),
      null,
    );
  const upper = others
    .filter((plan) => plan.rank > rank)
    .reduce<PlanResponse | null>(
      (best, plan) => (!best || plan.rank < best.rank ? plan : best),
      null,
    );
  return { lower, upper };
}

function priceOf(plan: PlanResponse | null, cycle: BillingCycle): Neighbor | null {
  const found = plan?.prices.find((price) => price.billing_cycle === cycle);
  return plan && found ? { name: plan.name, price: Number(found.price) } : null;
}

export function ranges(
  plans: readonly PlanResponse[],
  rank: number,
  excludeId?: string,
): Record<BillingCycle, CycleRange> {
  const { lower, upper } = neighbors(plans, rank, excludeId);
  return Object.fromEntries(
    CYCLES.map((cycle) => [cycle, { min: priceOf(lower, cycle), max: priceOf(upper, cycle) }]),
  ) as Record<BillingCycle, CycleRange>;
}

/** Motivo por el que un precio no respeta el orden comercial; `null` si lo respeta. */
export function rangeIssue(price: number, range: CycleRange, format: (n: number) => string) {
  if (range.min && price <= range.min.price)
    return `Debe ser mayor que ${format(range.min.price)} («${range.min.name}»).`;
  if (range.max && price >= range.max.price)
    return `Debe ser menor que ${format(range.max.price)} («${range.max.name}»).`;
  return null;
}

/** Errores por campo (`price_<ciclo>`, `rank`, `code`) frente a los planes existentes. */
export function planIssues(
  candidate: { rank: number | null; code?: string; prices: Prices },
  plans: readonly PlanResponse[],
  format: (n: number) => string,
  excludeId?: string,
): Record<string, string> {
  const issues: Record<string, string> = {};
  const others = plans.filter((plan) => plan.id !== excludeId);
  const code = candidate.code?.trim();
  if (code) {
    const taken = others.find((plan) => plan.code === code);
    if (taken) issues.code = `Ya lo usa «${taken.name}».`;
  }
  if (candidate.rank === null) return issues;
  const sameRank = others.find((plan) => plan.rank === candidate.rank);
  if (sameRank) {
    issues.rank = `Ya lo usa «${sameRank.name}»: elige otro orden.`;
    return issues;
  }
  const byCycle = ranges(plans, candidate.rank, excludeId);
  for (const cycle of CYCLES) {
    const price = candidate.prices[cycle];
    if (price === undefined) continue;
    const issue = rangeIssue(price, byCycle[cycle], format);
    if (issue) issues[`price_${cycle}`] = issue;
  }
  return issues;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
