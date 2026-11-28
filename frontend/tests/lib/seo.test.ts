import { faq } from '@/content/faq';
import { services } from '@/content/services';
import { site } from '@/content/site';
import {
  buildFaqJsonLd,
  buildOrganizationJsonLd,
  buildServicesJsonLd,
  serializeJsonLd,
} from '@/lib/seo';

describe('seo', () => {
  it('genera Organization con razón social y logotipo absoluto', () => {
    const data = buildOrganizationJsonLd(site, 'contacto@ejemplo.com');
    expect(data).toMatchObject({
      '@type': 'Organization',
      name: 'Beytcorp',
      legalName: 'Beytcorp Solutions SAC',
      logo: 'https://beytcorp.com/brand/logo-light.png',
    });
  });

  it('genera un Service por cada servicio', () => {
    const data = buildServicesJsonLd(services.items, site) as { itemListElement: unknown[] };
    expect(data.itemListElement).toHaveLength(services.items.length);
  });

  it('genera FAQPage desde las mismas preguntas', () => {
    const data = buildFaqJsonLd(faq.items) as { mainEntity: { name: string }[] };
    expect(data.mainEntity.map((q) => q.name)).toEqual(faq.items.map((item) => item.question));
  });

  it('escapa `<` para no cerrar el script', () => {
    const json = serializeJsonLd({ text: '</script><script>alert(1)</script>' });
    expect(json).not.toContain('<');
    expect(JSON.parse(json)).toEqual({ text: '</script><script>alert(1)</script>' });
  });
});
