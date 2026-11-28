import { about } from '@/content/about';
import { contact } from '@/content/contact';
import { faq } from '@/content/faq';
import { hero } from '@/content/hero';
import { navigation } from '@/content/navigation';
import { workProcess } from '@/content/process';
import { saas } from '@/content/saas';
import { services } from '@/content/services';
import { site } from '@/content/site';
import {
  aboutSchema,
  contactSchema,
  faqSchema,
  heroSchema,
  navigationSchema,
  processSchema,
  saasSchema,
  servicesSchema,
  siteSchema,
} from '@/lib/content-schema';

const cases = [
  ['site', siteSchema, site],
  ['navigation', navigationSchema, navigation],
  ['hero', heroSchema, hero],
  ['services', servicesSchema, services],
  ['saas', saasSchema, saas],
  ['process', processSchema, workProcess],
  ['about', aboutSchema, about],
  ['faq', faqSchema, faq],
  ['contact', contactSchema, contact],
] as const;

describe('contenido', () => {
  it.each(cases)('%s cumple su esquema', (_name, schema, data) => {
    const result = schema.safeParse(data);
    expect(result.success, result.error?.message).toBe(true);
  });

  it('los ids de servicios, pasos, valores y FAQ son únicos', () => {
    for (const list of [services.items, workProcess.steps, about.values, faq.items]) {
      const ids = list.map((item) => item.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('el servicio destacado es software a medida y va primero', () => {
    const featured = services.items.filter((item) => item.featured);
    expect(featured.map((item) => item.id)).toEqual(['software-a-medida']);
    expect(services.items[0]?.id).toBe('software-a-medida');
  });

  it('la navegación apunta a las secciones requeridas en orden', () => {
    expect(navigation.main.map((item) => item.label)).toEqual([
      'Inicio',
      'Servicios',
      'Proceso',
      'Nosotros',
      'FAQ',
      'Contacto',
    ]);
  });

  it('el hero no incluye cifras de clientes ni proyectos', () => {
    const text = JSON.stringify(hero).toLowerCase();
    expect(text).not.toMatch(/clientes|proyectos/);
  });

  it('cada solución SaaS tiene id único, tags, capturas y módulos', () => {
    const ids = saas.solutions.map((solution) => solution.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const solution of saas.solutions) {
      expect(solution.sector.tags.length).toBeGreaterThan(0);
      expect(solution.screenshots.length).toBeGreaterThan(0);
      expect(solution.modules.length).toBeGreaterThanOrEqual(2);
      for (const shot of solution.screenshots) {
        expect(shot.src.startsWith(`/images/saas/${solution.id}/`)).toBe(true);
      }
    }
  });
});
