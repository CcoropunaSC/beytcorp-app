import { describe, expect, it } from 'vitest';
import {
  parseBenefit,
  planHighlights,
  toPlanSummary,
  toSolution,
} from '@/features/catalog/to-solution';
import { homeFor, safeNext } from '@/features/auth/routes';
import {
  cycleOrTrial,
  date,
  money,
  PERIOD_STATUS_LABELS,
  periodAmount,
  periodPayment,
  taxIdText,
} from '@/features/app/format';
import type { SubscriptionResponse } from '@/lib/central/types';
import type { PublicProduct } from '@/lib/central/types';

const product: PublicProduct = {
  code: 'beyt-retail',
  name: 'Beyt Retail',
  tagline: null,
  description: 'Inventario y ventas.',
  tags: ['Retail', 'Abarrotes'],
  accent: 'amber',
  highlights: [{ title: 'Inventario', description: 'Stock en línea.', icon: 'archive-box' }],
  screenshots: [{ image_url: 'https://images.test/catalog/a.webp', alt: 'Captura', caption: null }],
  show_plans: true,
  plans: [
    {
      code: 'pro',
      name: 'Pro',
      description: '10 usuarios\n\n  Ventas ilimitadas  \nFacturación',
      currency: 'PEN',
      trial_days: 14,
      is_featured: true,
      prices: [
        { billing_cycle: 'monthly', price: '149.00', monthly_equivalent: '149.00' },
        { billing_cycle: 'annual', price: '1490.00', monthly_equivalent: '124.17' },
      ],
    },
  ],
};

describe('catálogo de la central → landing', () => {
  it('mapea producto, tono, capturas, módulos y planes', () => {
    const solution = toSolution(product);
    expect(solution.sector).toEqual({ tags: ['Retail', 'Abarrotes'], tone: 'amber' });
    expect(solution.screenshots[0]).toEqual({
      src: 'https://images.test/catalog/a.webp',
      alt: 'Captura',
    });
    expect(solution.modules[0]?.title).toBe('Inventario');
    expect(solution.plans).toHaveLength(1);
  });

  it('el plan muestra el menor precio mensual y una línea de la descripción por beneficio', () => {
    const plan = toPlanSummary(product.plans[0]!);
    expect(plan.monthlyFrom).toBe('124.17');
    expect(plan.prices.map((p) => p.cycle)).toEqual(['monthly', 'annual']);
    expect(plan.highlights).toEqual([
      { label: '10 usuarios' },
      { label: 'Ventas ilimitadas' },
      { label: 'Facturación' },
    ]);
    expect(toPlanSummary({ ...product.plans[0]!, description: null }).highlights).toEqual([]);
  });

  it('respeta si la solución muestra sus planes', () => {
    expect(toSolution(product).showPlans).toBe(true);
    expect(toSolution({ ...product, show_plans: false, plans: [] }).showPlans).toBe(false);
  });

  it('un tono desconocido usa el primario', () => {
    expect(toSolution({ ...product, accent: 'rosa' }).sector.tone).toBe('primary');
  });
});

describe('rutas tras el ingreso', () => {
  it('lleva al staff a la consola y al cliente al portal', () => {
    expect(homeFor('owner')).toBe('/admin');
    expect(homeFor('customer_admin')).toBe('/portal');
  });

  it('solo acepta `next` interno y de su zona', () => {
    expect(safeNext('/portal/pedidos', 'customer_admin')).toBe('/portal/pedidos');
    expect(safeNext('/admin', 'customer_admin')).toBeNull();
    expect(safeNext('//evil.com/portal', 'customer_admin')).toBeNull();
    expect(safeNext('https://evil.com', 'owner')).toBeNull();
    expect(safeNext('/administrador', 'owner')).toBeNull();
  });
});

describe('formatos', () => {
  it('fechas de calendario, dinero y ciclo', () => {
    expect(date('2026-11-14')).toBe('14/11/2026');
    expect(date(null)).toBe('—');
    expect(money('149.5')).toContain('149.50');
    expect(cycleOrTrial(null, true)).toBe('Prueba');
    expect(cycleOrTrial('annual', false)).toBe('Anual');
  });
});

describe('textos compartidos por consola y portal', () => {
  const period = {
    is_trial: false,
    amount_due: '149.00',
    currency: 'PEN',
    status: 'scheduled',
    payment: { paid_on: '2026-11-20', method: 'yape', reference: '123' },
  } as unknown as SubscriptionResponse;

  it('estado, monto y pago de un periodo se nombran igual en los dos', () => {
    expect(PERIOD_STATUS_LABELS[period.status]).toBe('Programado');
    expect(periodAmount(period)).toContain('149.00');
    expect(periodPayment(period)).toBe('20/11/2026 · Yape · Op. 123');
    const trial = { ...period, is_trial: true, payment: null };
    expect(periodAmount(trial)).toBe('Prueba sin costo');
    expect(periodPayment(trial)).toBe('Sin costo');
  });

  it('documento legible', () => {
    expect(taxIdText('foreign_id', 'X1')).toBe('Doc. extranjero X1');
    expect(taxIdText('ruc', '20123456786')).toBe('RUC 20123456786');
  });
});

describe('beneficios del plan («Etiqueta: valor»)', () => {
  it.each([
    ['Usuarios: 3', { label: 'Usuarios', value: '3' }],
    ['Créditos mensuales: 1,000', { label: 'Créditos mensuales', value: '1,000' }],
    ['Soporte: lunes a viernes', { label: 'Soporte', value: 'lunes a viernes' }],
    ['Nota: valor: con dos puntos', { label: 'Nota', value: 'valor: con dos puntos' }],
    ['Facturación electrónica', { label: 'Facturación electrónica' }],
    ['Horario 9:00 a 18:00', { label: 'Horario 9:00 a 18:00' }],
    ['Proporción 1:1', { label: 'Proporción 1:1' }],
    [': 3', { label: ': 3' }],
  ])('«%s»', (line, expected) => {
    expect(parseBenefit(line)).toEqual(expected);
  });

  it('planHighlights recorta, omite líneas vacías y separa cada una', () => {
    expect(planHighlights('  Usuarios:   3  \n\nFacturación\n')).toEqual([
      { label: 'Usuarios', value: '3' },
      { label: 'Facturación' },
    ]);
  });
});

describe('beneficios con ayuda («Etiqueta (ayuda): valor»)', () => {
  it.each([
    ['Usuarios (incluye admin): 3', { label: 'Usuarios', hint: 'incluye admin', value: '3' }],
    ['Usuarios(incluye admin): 3', { label: 'Usuarios', hint: 'incluye admin', value: '3' }],
    [
      'Soporte (nota: horario de Lima): 24/7',
      { label: 'Soporte', hint: 'nota: horario de Lima', value: '24/7' },
    ],
    ['Facturación (SUNAT)', { label: 'Facturación', hint: 'SUNAT' }],
    ['Usuarios (): 3', { label: 'Usuarios ()', value: '3' }],
    ['Plan (anual) con descuento', { label: 'Plan (anual) con descuento' }],
    ['(solo ayuda): 3', { label: '(solo ayuda)', value: '3' }],
  ])('«%s»', (line, expected) => {
    expect(parseBenefit(line)).toEqual(expected);
  });

  it('la tarjeta usa la frase corta y el detalle la descripción', () => {
    const solution = toSolution({ ...product, tagline: 'Vende más', description: 'Larga' });
    expect(solution.tagline).toBe('Vende más');
    expect(solution.description).toBe('Larga');
    expect(toSolution({ ...product, tagline: null }).tagline).toBeUndefined();
  });
});
