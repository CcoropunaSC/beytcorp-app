import { ROUTES, SECTION_IDS } from '@/lib/constants';
import type { NavigationContent } from '@/types/content';

const anchor = (id: string) => `/#${id}`;

export const navigation: NavigationContent = {
  main: [
    { label: 'Inicio', href: anchor(SECTION_IDS.hero), sectionId: SECTION_IDS.hero },
    { label: 'Servicios', href: anchor(SECTION_IDS.services), sectionId: SECTION_IDS.services },
    { label: 'Proceso', href: anchor(SECTION_IDS.process), sectionId: SECTION_IDS.process },
    { label: 'Nosotros', href: anchor(SECTION_IDS.about), sectionId: SECTION_IDS.about },
    { label: 'FAQ', href: anchor(SECTION_IDS.faq), sectionId: SECTION_IDS.faq },
    { label: 'Contacto', href: anchor(SECTION_IDS.contact), sectionId: SECTION_IDS.contact },
  ],
  featured: { label: 'Soluciones SaaS', href: ROUTES.saas },
};
