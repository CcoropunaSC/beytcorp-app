import { describe, expect, it } from 'vitest';
import {
  parsePrices,
  planIssues,
  ranges,
  savings,
  suggestedPrice,
} from '@/features/admin/plans/pricing';
import { planCreateSchema, planPricesSchema } from '@/features/admin/schemas/catalog';
import type { PlanResponse } from '@/lib/central/types';

function plan(id: string, name: string, rank: number, monthly: string, annual?: string) {
  const prices = [{ billing_cycle: 'monthly', price: monthly }];
  if (annual) prices.push({ billing_cycle: 'annual', price: annual });
  return { id, name, code: name.toLowerCase(), rank, currency: 'PEN', prices } as PlanResponse;
}

const PLANS = [plan('1', 'Básico', 10, '79', '790'), plan('2', 'Premium', 30, '299', '2990')];
const soles = (n: number) => `S/ ${n}`;

describe('calculadora de precios', () => {
  it('aplica el descuento por ciclo y redondea a soles enteros', () => {
    expect(suggestedPrice(149, 'monthly', 0)).toBe(149);
    expect(suggestedPrice(149, 'quarterly', 5)).toBe(425); // 447 − 5 %
    expect(suggestedPrice(149, 'annual', 17)).toBe(1484); // 1788 − 17 %
  });

  it('muestra el ahorro frente a pagar mes a mes', () => {
    const rows = savings(parsePrices({ monthly: '100', annual: '1000', quarterly: 'x' }));
    expect(rows.map((r) => r.cycle)).toEqual(['monthly', 'annual']);
    const annual = rows.find((r) => r.cycle === 'annual')!;
    expect(annual).toMatchObject({ saving: 200, savingPct: 17, monthlyEquivalent: 83.33 });
  });
});

describe('orden comercial (BC-08) mientras se completa el formulario', () => {
  it('rango por ciclo entre el plan inferior y el superior', () => {
    const byCycle = ranges(PLANS, 20);
    expect(byCycle.monthly.min).toEqual({ name: 'Básico', price: 79 });
    expect(byCycle.monthly.max).toEqual({ name: 'Premium', price: 299 });
    expect(byCycle.quarterly).toEqual({ min: null, max: null }); // ningún vecino lo vende
  });

  it('marca cada precio fuera de rango, y el orden o el código repetidos', () => {
    const issues = planIssues({ rank: 20, prices: { monthly: 320, annual: 700 } }, PLANS, soles);
    expect(issues.price_monthly).toBe('Debe ser menor que S/ 299 («Premium»).');
    expect(issues.price_annual).toBe('Debe ser mayor que S/ 790 («Básico»).');
    expect(planIssues({ rank: 30, prices: {} }, PLANS, soles).rank).toMatch(/Premium/);
    expect(planIssues({ rank: 20, code: 'básico', prices: {} }, PLANS, soles).code).toMatch(
      /Básico/,
    );
  });

  it('al editar precios no se compara consigo mismo', () => {
    expect(planIssues({ rank: 10, prices: { monthly: 90 } }, PLANS, soles, '1')).toEqual({});
  });

  it('los esquemas bloquean el guardado con el error en su campo', () => {
    const create = planCreateSchema(PLANS).safeParse({
      code: 'pro',
      name: 'Pro',
      rank: '20',
      trial_days: '0',
      description: '',
      price_monthly: '320',
      price_quarterly: '',
      price_semiannual: '',
      price_annual: '',
    });
    expect(create.success).toBe(false);
    expect(create.error?.issues.map((i) => i.path[0])).toContain('price_monthly');
    const edit = planPricesSchema(['monthly'], { plans: PLANS, plan: PLANS[0]! }).safeParse({
      price_monthly: '300',
    });
    expect(edit.error?.issues[0]?.message).toMatch(/menor que/);
  });
});
