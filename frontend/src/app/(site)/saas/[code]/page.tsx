import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AuroraBackdrop } from '@/components/ui/aurora-backdrop/AuroraBackdrop';
import { Card } from '@/components/ui/card/Card';
import { Container } from '@/components/ui/container/Container';
import { SaasSolutionDetail } from '@/components/sections/saas/SaasSolutionDetail';
import { ShareLinkButton } from '@/components/sections/saas/ShareLinkButton';
import { saas } from '@/content/saas';
import { site } from '@/content/site';
import { toSolution } from '@/features/catalog/to-solution';
import { getPublicProduct } from '@/lib/central/catalog';
import { ROUTES } from '@/lib/constants';
import { buildSoftwareJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/layout/json-ld/JsonLd';
import type { SaasSolution } from '@/types/content';

/** Se arma en cada visita con el catálogo vigente de la central. */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ code: string }> };

/** El SaaS desde la central; si no responde, del contenido local; 404 si no existe. */
async function loadSolution(code: string): Promise<SaasSolution> {
  const product = await getPublicProduct(code);
  if (product === undefined) notFound();
  const solution = product ? toSolution(product) : saas.solutions.find((s) => s.id === code);
  if (!solution) notFound();
  return solution;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { code } = await params;
  const solution = await loadSolution(code);
  const path = `${ROUTES.saas}/${solution.id}`;
  const image = solution.screenshots[0];
  const title = `${solution.name}: ${solution.sector.tags.join(', ')}`;
  return {
    title,
    description: solution.description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      url: path,
      title: `${title} · ${site.name}`,
      description: solution.description,
      ...(image
        ? { images: [{ url: new URL(image.src, site.url).toString(), alt: image.alt }] }
        : {}),
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title,
      description: solution.description,
    },
  };
}

/**
 * Página propia de un SaaS (`/saas/<código>`): para buscadores y para compartirla con clientes.
 * Capturas, módulos y el comparador de planes; cada plan lleva al formulario de contacto.
 */
export default async function SaasProductPage({ params }: Params) {
  const { code } = await params;
  const solution = await loadSolution(code);
  const url = `${site.url}${ROUTES.saas}/${solution.id}`;
  return (
    <section
      aria-label={solution.name}
      className="relative isolate min-h-dvh overflow-hidden bg-canvas pt-32 pb-20 theme-dark lg:pt-40 lg:pb-28"
    >
      <AuroraBackdrop intensity="soft" />
      <JsonLd data={buildSoftwareJsonLd(solution, url, site)} />
      <Container>
        <nav aria-label="Ruta" className="mb-6 text-sm text-body">
          <Link href={ROUTES.saas} className="hover:text-ink hover:underline">
            Soluciones SaaS
          </Link>{' '}
          / <span className="text-ink">{solution.name}</span>
        </nav>
        <Card variant="elevated" className="p-4 sm:p-6 lg:p-8">
          <SaasSolutionDetail
            solution={solution}
            modulesTitle={saas.allModulesTitle}
            ctaHref={saas.contactHref}
            actions={<ShareLinkButton url={url} title={solution.name} />}
          />
        </Card>
      </Container>
    </section>
  );
}
