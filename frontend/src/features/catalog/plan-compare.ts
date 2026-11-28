/**
 * Comparador de planes de la landing (funciones puras): ciclos que se venden, precio de cada plan
 * en el ciclo elegido y el ahorro frente a pagar mes a mes.
 */
import type { SaasPlanPrice, SaasPlanSummary } from '@/types/content';

export type Cycle = SaasPlanPrice['cycle'];

export const CYCLE_ORDER: readonly Cycle[] = ['monthly', 'quarterly', 'semiannual', 'annual'];

export const CYCLE_MONTHS: Record<Cycle, number> = {
  monthly: 1,
  quarterly: 3,
  semiannual: 6,
  annual: 12,
};

export const CYCLE_NAMES: Record<Cycle, { label: string; per: string }> = {
  monthly: { label: 'Mensual', per: 'al mes' },
  quarterly: { label: 'Trimestral', per: 'cada 3 meses' },
  semiannual: { label: 'Semestral', per: 'cada 6 meses' },
  annual: { label: 'Anual', per: 'al año' },
};

/** Ciclos que vende al menos un plan, de mensual a anual. */
export function offeredCycles(plans: readonly SaasPlanSummary[]): Cycle[] {
  const sold = new Set(plans.flatMap((plan) => plan.prices.map((p) => p.cycle)));
  return CYCLE_ORDER.filter((cycle) => sold.has(cycle));
}

/** Ciclo inicial: mensual si existe (el precio más fácil de comparar); si no, el primero. */
export function defaultCycle(plans: readonly SaasPlanSummary[]): Cycle | undefined {
  const cycles = offeredCycles(plans);
  return cycles.includes('monthly') ? 'monthly' : cycles[0];
}

export type PlanInCycle = {
  price: number;
  monthlyEquivalent: number;
  /** Ahorro frente al ciclo más corto que vende el plan, pagado mes a mes: monto y %. */
  saving: number;
  savingPct: number;
};

export function planInCycle(plan: SaasPlanSummary, cycle: Cycle): PlanInCycle | null {
  const found = plan.prices.find((p) => p.cycle === cycle);
  if (!found) return null;
  const base = CYCLE_ORDER.map((c) => plan.prices.find((p) => p.cycle === c)).find(Boolean);
  const baseMonthly = Number(base?.monthlyEquivalent ?? found.monthlyEquivalent);
  const monthlyEquivalent = Number(found.monthlyEquivalent);
  const price = Number(found.price);
  const full = baseMonthly * CYCLE_MONTHS[cycle];
  const saving = Math.max(0, Math.round(full - price));
  const savingPct = full > 0 ? Math.round((saving / full) * 100) : 0;
  return { price, monthlyEquivalent, saving, savingPct };
}

/** Mayor ahorro de un ciclo entre los planes, para destacarlo en el selector. */
export function bestSaving(plans: readonly SaasPlanSummary[], cycle: Cycle): number {
  return Math.max(0, ...plans.map((plan) => planInCycle(plan, cycle)?.savingPct ?? 0));
}

/** Parámetro de la URL con el mensaje que precarga el formulario de contacto. */
export const INTEREST_PARAM = 'interes';

/** Mensaje predeterminado del formulario al elegir un plan («Lo quiero»). */
export function interestMessage(solution: string, plan: SaasPlanSummary, cycle: Cycle): string {
  const payment = CYCLE_NAMES[cycle].label.toLowerCase();
  return `Hola, me interesa el plan ${plan.name} de ${solution} con pago ${payment}. ¿Me ayudan a contratarlo?`;
}

/** Enlace al formulario de contacto con el mensaje en la URL (`/?interes=…#contacto`). */
export function interestHref(contactHref: string, message: string): string {
  const [path, hash] = contactHref.split('#');
  const query = new URLSearchParams({ [INTEREST_PARAM]: message }).toString();
  return `${path || '/'}?${query}${hash ? `#${hash}` : ''}`;
}
