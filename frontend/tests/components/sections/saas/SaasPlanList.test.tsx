import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SaasPlanList } from '@/components/sections/saas/SaasPlanList';
import { SaasSolutionCard } from '@/components/sections/saas/SaasSolutionCard';
import { SaasSolutionDetail } from '@/components/sections/saas/SaasSolutionDetail';
import { bestSaving, offeredCycles, planInCycle } from '@/features/catalog/plan-compare';
import type { SaasPlanSummary, SaasSolution } from '@/types/content';

function plan(
  code: string,
  monthly: string,
  annual?: string,
  extra: Partial<SaasPlanSummary> = {},
) {
  const prices: SaasPlanSummary['prices'] = [
    { cycle: 'monthly', price: monthly, monthlyEquivalent: monthly },
    ...(annual
      ? [
          {
            cycle: 'annual' as const,
            price: annual,
            monthlyEquivalent: (Number(annual) / 12).toFixed(2),
          },
        ]
      : []),
  ];
  return {
    code,
    name: code.toUpperCase(),
    currency: 'PEN',
    monthlyFrom: monthly,
    prices,
    trialDays: 0,
    featured: false,
    highlights: [{ label: `Beneficio ${code}` }],
    ...extra,
  } satisfies SaasPlanSummary;
}

const PLANS = [
  plan('basico', '79', '790', { trialDays: 14 }),
  plan('pro', '149', '1490', { featured: true }),
  plan('empresa', '299'),
];

describe('comparador de planes', () => {
  it('ciclos vendidos, precio por ciclo y ahorro frente al mensual', () => {
    expect(offeredCycles(PLANS)).toEqual(['monthly', 'annual']);
    expect(planInCycle(PLANS[1]!, 'annual')).toEqual({
      price: 1490,
      monthlyEquivalent: 124.17,
      saving: 298,
      savingPct: 17,
    });
    expect(planInCycle(PLANS[2]!, 'annual')).toBeNull();
    expect(bestSaving(PLANS, 'annual')).toBe(17);
  });

  it('cambia todos los planes al mismo ciclo y «Lo quiero» abre WhatsApp', () => {
    render(<SaasPlanList plans={PLANS} solutionName="Ferrexie" />);
    expect(screen.getAllByText('al mes')).toHaveLength(3);
    fireEvent.click(screen.getByRole('radio', { name: /Anual/ }));
    expect(screen.getByRole('radio', { name: /Anual/ })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getAllByText('al año')).toHaveLength(2);
    expect(screen.getByText('No se ofrece en este ciclo.')).toBeInTheDocument();
    const pro = screen.getByText('PRO').closest('li')!;
    expect(within(pro).getByText('Recomendado')).toBeInTheDocument();
    expect(within(pro).getByText(/Ahorras S\/\s?298\.00 al año/)).toBeInTheDocument();
    expect(screen.getByText('14 días de prueba gratis')).toBeInTheDocument();
    const link = screen.getAllByRole('link', { name: 'Lo quiero' })[1]!;
    expect(link).toHaveAttribute('target', '_blank');
    const url = new URL(link.getAttribute('href')!);
    expect(url.origin + url.pathname).toBe('https://wa.me/51999999999');
    expect(url.searchParams.get('text')).toBe(
      'Hola, me interesa el plan PRO de Ferrexie con pago anual. ¿Me ayudan a contratarlo?',
    );
  });

  it('una solución sin planes publicados invita a cotizar por WhatsApp', () => {
    const solution: SaasSolution = {
      id: 'x',
      name: 'Beyt Salud',
      description: 'Clínicas',
      sector: { tags: ['Salud'], tone: 'primary' },
      screenshots: [],
      modules: [],
      plans: [],
      showPlans: false,
    };
    render(<SaasSolutionDetail solution={solution} modulesTitle="Módulos" />);
    expect(screen.queryByText('Planes y precios')).not.toBeInTheDocument();
    const href = screen.getByRole('link', { name: /Cotiza esta solución/ }).getAttribute('href')!;
    expect(new URL(href).searchParams.get('text')).toBe(
      'Hola, me interesa Beyt Salud. ¿Me envían una propuesta para mi empresa?',
    );
  });

  it('la tarjeta de /saas es sencilla: frase corta, sin módulos, y lleva al detalle', () => {
    const modules = ['Ventas', 'Caja', 'Inventario', 'Compras', 'Reportes', 'SUNAT'].map(
      (title) => ({
        title,
        description: `${title} en línea.`,
        icon: (() => null) as never,
      }),
    );
    const solution: SaasSolution = {
      id: 'ferrexie',
      name: 'Beyt POS',
      tagline: 'Vende y factura',
      description: 'Comercios',
      sector: { tags: ['Retail'], tone: 'primary' },
      screenshots: [{ src: '/a.webp', alt: 'Captura' }],
      modules,
      plans: [PLANS[0]!],
      showPlans: true,
    };
    render(<SaasSolutionCard solution={solution} href="/saas/ferrexie" />);
    expect(screen.getByRole('heading', { name: 'Beyt POS' })).toBeInTheDocument();
    expect(screen.getByText('Vende y factura')).toBeInTheDocument();
    expect(screen.queryByText('Comercios')).not.toBeInTheDocument();
    expect(screen.queryByText('Ventas')).not.toBeInTheDocument();
    expect(screen.queryByText('Planes y precios')).not.toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver detalle de Beyt POS' })).toHaveAttribute(
      'href',
      '/saas/ferrexie',
    );
  });
});

describe('beneficio con ayuda', () => {
  it('muestra la etiqueta, el valor y la ayuda como tooltip', () => {
    const plans = [
      plan('pro', '100', undefined, {
        highlights: [{ label: 'Usuarios', hint: 'incluye admin', value: '3' }],
      }),
    ];
    render(<SaasPlanList plans={plans} solutionName="Beyt POS" />);
    expect(screen.getByText('Usuarios')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByRole('tooltip')).toHaveTextContent('incluye admin');
  });
});

describe('detalle de la solución', () => {
  it('muestra la frase corta junto a las capturas y la descripción completa debajo', () => {
    const solution: SaasSolution = {
      id: 'beytpos',
      name: 'Beyt POS',
      tagline: 'Vende y factura',
      description: 'Primer párrafo.\nSegundo párrafo.',
      sector: { tags: ['Retail'], tone: 'primary' },
      screenshots: [],
      modules: [],
      showPlans: false,
    };
    render(<SaasSolutionDetail solution={solution} modulesTitle="Módulos" />);
    expect(screen.getByText('Vende y factura')).toBeInTheDocument();
    expect(screen.getByText(/Primer párrafo\.\s+Segundo párrafo\./)).toBeInTheDocument();
  });
});
