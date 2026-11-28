import { date } from '@/features/app/format';
import type { PlanResponse } from '@/lib/central/types';

/**
 * Reglas de «Renovar», «Subir de plan» y «Bajar de plan» que la consola aplica antes de cotizar
 * (la central las vuelve a validar). Sin dependencias de servidor: se prueban aparte.
 *
 * - Renovar: el mismo plan (el ciclo se puede cambiar, política §5).
 * - Subir de plan: solo superiores. Vigente pagado: hoy, mismo ciclo, diferencia proporcional
 *   (§4.1). En prueba: hoy, periodo completo. En gracia o suspendida: renovación con el plan
 *   superior (§3.3).
 * - Bajar de plan: solo inferiores, siempre en la renovación (§4.2).
 */

/** Operación y ruta de la central (`/subscriptions/<operation>`). */
export type Operation = 'renew' | 'change' | 'downgrade';

/** Momento del periodo de referencia: decide fechas y si la subida conserva el ciclo. */
export type PeriodMoment = 'current' | 'trial' | 'grace' | 'ended';

/** Periodo de referencia (el vigente, o el último si ya venció), para las reglas. */
export type CurrentPeriod = {
  planId: string;
  cycle: string | null;
  isTrial: boolean;
  rank: number;
  endsOn: string;
  moment: PeriodMoment;
};

/** Planes de cada operación: el mismo, los superiores o los inferiores (solo activos). */
export function eligiblePlans(
  plans: PlanResponse[],
  operation: Operation,
  current?: CurrentPeriod,
) {
  const active = plans.filter((p) => p.is_active);
  if (!current) return operation === 'renew' ? active : [];
  if (operation === 'renew') return active.filter((p) => p.id === current.planId);
  if (operation === 'change') return active.filter((p) => p.rank > current.rank);
  return active.filter((p) => p.rank < current.rank);
}

/** La subida de un periodo pagado vigente conserva su ciclo (política §4.1). */
export function keepsCycle(operation: Operation, current?: CurrentPeriod): boolean {
  return operation === 'change' && current?.moment === 'current';
}

export function cycleFor(
  plan: PlanResponse | undefined,
  preferred: string | null | undefined,
): string {
  if (!plan) return '';
  const offered = plan.prices.some((p) => p.billing_cycle === preferred);
  return offered && preferred ? preferred : (plan.prices[0]?.billing_cycle ?? '');
}

/** Cuándo empieza el periodo nuevo cuando sigue al actual (renovar, bajar, subir en gracia). */
function renewalTiming(current: CurrentPeriod): string {
  if (current.moment === 'grace')
    return `empieza al día siguiente del vencimiento (${date(current.endsOn)}) y se activa hoy`;
  if (current.moment === 'ended') return 'empieza hoy';
  return `empieza al terminar el periodo actual (${date(current.endsOn)})`;
}

const MOMENT_HINTS: Record<Operation, (current: CurrentPeriod) => string> = {
  renew: (c) =>
    `Mismo plan: el periodo nuevo ${renewalTiming(c)}. Puedes cambiar el ciclo; para cambiar de plan, usa «Subir de plan» o «Bajar de plan».`,
  change: (c) => {
    if (c.moment === 'current')
      return `Aplica hoy y conserva el vencimiento (${date(c.endsOn)}); se paga la diferencia proporcional.`;
    if (c.moment === 'trial')
      return 'Empieza hoy con un periodo completo del ciclo elegido; la prueba termina hoy y no se abre otra.';
    return `Es una renovación con el plan superior: el periodo ${renewalTiming(c)}.`;
  },
  downgrade: (c) =>
    `Se aplica en la renovación: el periodo con el plan inferior ${renewalTiming(c)}, al precio vigente.`,
};

export function planHint(operation: Operation, plan?: PlanResponse, current?: CurrentPeriod) {
  if (!plan || !current) return undefined;
  return MOMENT_HINTS[operation](current);
}

/** Por qué no hay planes para la operación. */
export function noPlansText(operation: Operation, current?: CurrentPeriod): string {
  if (operation === 'change') return 'No hay un plan superior activo.';
  if (operation === 'downgrade') return 'No hay un plan inferior activo.';
  return current
    ? 'El plan actual está desactivado: usa «Subir de plan» o «Bajar de plan».'
    : 'No hay planes activos.';
}
