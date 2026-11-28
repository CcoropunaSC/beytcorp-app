import type { Metadata } from 'next';
import { SaasSection } from '@/components/sections/saas/SaasSection';
import { saas } from '@/content/saas';
import { toSolution } from '@/features/catalog/to-solution';
import { getPublicCatalog } from '@/lib/central/catalog';

export const metadata: Metadata = {
  title: 'Soluciones SaaS',
  description:
    'Plataformas en la nube listas para tu rubro: planes, precios y módulos de cada solución SaaS de Beytcorp.',
  alternates: { canonical: '/saas' },
};

/** Se arma en cada visita con el catálogo vigente de la central. */
export const dynamic = 'force-dynamic';

export default async function SaasPage() {
  const catalog = await getPublicCatalog();
  // Sin respuesta de la central (o sin SaaS publicados), se muestra el contenido local.
  const content = catalog?.length ? { ...saas, solutions: catalog.map(toSolution) } : saas;
  return <SaasSection id="soluciones" content={content} standalone />;
}
