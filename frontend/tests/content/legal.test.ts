import { describe, expect, it } from 'vitest';
import { privacyPolicy, termsAndConditions } from '@/content/legal';
import { buildSoftwareJsonLd } from '@/lib/seo';
import { site } from '@/content/site';
import type { SaasSolution } from '@/types/content';

describe('documentos legales', () => {
  it('privacidad y términos incluyen el correo de contacto y sus apartados clave', () => {
    const privacy = JSON.stringify(privacyPolicy('hola@beyt.pe'));
    expect(privacy).toContain('hola@beyt.pe');
    expect(privacy).toContain('Ley N.° 29733');
    expect(privacy).toContain('Autoridad Nacional de Protección de Datos Personales');
    const terms = termsAndConditions('hola@beyt.pe');
    expect(terms.map((s) => s.id)).toContain('responsabilidad');
    expect(JSON.stringify(terms)).toContain('Política de suscripciones');
  });
});

describe('SEO de la página de un SaaS', () => {
  const solution: SaasSolution = {
    id: 'ferrexie',
    name: 'Ferrexie',
    description: 'Gestión para comercios.',
    sector: { tags: ['Retail'], tone: 'primary' },
    screenshots: [],
    modules: [],
    showPlans: true,
    plans: [
      {
        code: 'pro',
        name: 'Pro',
        currency: 'PEN',
        monthlyFrom: '124.17',
        prices: [
          { cycle: 'monthly', price: '149.00', monthlyEquivalent: '149.00' },
          { cycle: 'annual', price: '1490.00', monthlyEquivalent: '124.17' },
        ],
        trialDays: 0,
        featured: true,
        highlights: [],
      },
    ],
  };

  it('publica el software con el rango de precios mensuales', () => {
    const data = buildSoftwareJsonLd(solution, `${site.url}/saas/ferrexie`, site);
    expect(data).toMatchObject({
      '@type': 'SoftwareApplication',
      name: 'Ferrexie',
      offers: { lowPrice: '124.17', highPrice: '149.00', priceCurrency: 'PEN' },
    });
    expect(buildSoftwareJsonLd({ ...solution, showPlans: false }, 'x', site)).not.toHaveProperty(
      'offers',
    );
  });
});
