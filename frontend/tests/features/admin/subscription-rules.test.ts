import { describe, expect, it } from 'vitest';
import {
  type CurrentPeriod,
  eligiblePlans,
  keepsCycle,
  noPlansText,
  planHint,
} from '@/features/admin/forms/subscription-rules';
import type { PlanResponse } from '@/lib/central/types';

const plan = (id: string, rank: number, is_active = true) =>
  ({ id, rank, is_active, name: id, prices: [] }) as unknown as PlanResponse;
const plans = [plan('basic', 10), plan('pro', 20), plan('enterprise', 30), plan('old', 5, false)];
const paid: CurrentPeriod = {
  planId: 'pro',
  cycle: 'monthly',
  isTrial: false,
  rank: 20,
  endsOn: '2026-12-24',
  moment: 'current',
};
const trial: CurrentPeriod = {
  ...paid,
  planId: 'basic',
  rank: 10,
  isTrial: true,
  cycle: null,
  moment: 'trial',
};
const ids = (list: PlanResponse[]) => list.map((p) => p.id);

describe('renovar, subir y bajar de plan: cada acción con su lógica', () => {
  it('renovar ofrece solo el mismo plan; subir, superiores; bajar, inferiores', () => {
    expect(ids(eligiblePlans(plans, 'renew', paid))).toEqual(['pro']);
    expect(ids(eligiblePlans(plans, 'change', paid))).toEqual(['enterprise']);
    expect(ids(eligiblePlans(plans, 'downgrade', paid))).toEqual(['basic']); // sin inactivos
    expect(ids(eligiblePlans(plans, 'renew'))).toHaveLength(3); // sin periodo anterior
  });

  it('solo la subida de un periodo pagado vigente conserva el ciclo', () => {
    expect(keepsCycle('change', paid)).toBe(true);
    expect(keepsCycle('change', trial)).toBe(false);
    expect(keepsCycle('change', { ...paid, moment: 'grace' })).toBe(false);
    expect(keepsCycle('renew', paid)).toBe(false);
  });

  it('explica cuándo aplica cada acción según el momento', () => {
    expect(planHint('renew', plans[1], paid)).toMatch(/^Mismo plan: .*al terminar el periodo/);
    expect(planHint('change', plans[2], paid)).toMatch(
      /^Aplica hoy y conserva el vencimiento \(24\/12\/2026\)/,
    );
    expect(planHint('change', plans[1], trial)).toMatch(/Empieza hoy.*no se abre otra/);
    expect(planHint('change', plans[2], { ...paid, moment: 'grace' })).toMatch(
      /renovación con el plan superior.*se activa hoy/,
    );
    expect(planHint('downgrade', plans[0], paid)).toMatch(/^Se aplica en la renovación/);
    expect(planHint('renew', plans[1], { ...paid, moment: 'ended' })).toMatch(/empieza hoy/);
  });

  it('avisa si no hay planes para la acción', () => {
    expect(eligiblePlans(plans, 'downgrade', trial)).toEqual([]);
    expect(noPlansText('downgrade', trial)).toBe('No hay un plan inferior activo.');
    expect(noPlansText('renew', { ...paid, planId: 'old' })).toMatch(/desactivado/);
  });
});
