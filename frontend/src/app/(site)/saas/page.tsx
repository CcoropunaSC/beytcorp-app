import type { Metadata } from 'next';
import { SaasSection } from '@/components/sections/saas/SaasSection';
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
  // Solo SaaS de la central: sin publicados, o si no responde (`null`), la sección muestra un aviso.
  return <SaasSection id="soluciones" solutions={catalog?.map(toSolution) ?? null} standalone />;
}
