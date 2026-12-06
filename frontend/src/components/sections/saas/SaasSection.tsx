import type { ReactNode } from 'react';
import { Container } from '@/components/ui/container/Container';
import { AuroraBackdrop } from '@/components/ui/aurora-backdrop/AuroraBackdrop';
import { Reveal } from '@/components/ui/reveal/Reveal';
import { SectionHeading } from '@/components/ui/section-heading/SectionHeading';
import { cn } from '@/lib/cn';
import { ROUTES } from '@/lib/constants';
import { saasCopy } from '@/features/catalog/copy';
import type { SaasSolution } from '@/types/content';
import { SaasNotice } from './SaasNotice';
import { SaasSolutionCard } from './SaasSolutionCard';

export interface SaasSectionProps {
  readonly id: string;
  /** SaaS publicados en la central; `null` si la central no respondió. */
  readonly solutions: readonly SaasSolution[] | null;
  /** Contenido adicional bajo el carrusel, sin modificar la sección. */
  readonly children?: ReactNode;
  /** Como página propia: título `h1` y espacio para la barra fija. */
  readonly standalone?: boolean;
}

const TITLE_ID = 'saas-title';

/**
 * Soluciones SaaS: una tarjeta por solución publicada en la central (tags, descripción y módulos
 * destacados). Sin soluciones, o si la central no responde, un aviso en su lugar.
 */
export function SaasSection({ id, solutions, children, standalone = false }: SaasSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={TITLE_ID}
      className={cn(
        'relative isolate overflow-hidden bg-canvas py-24 lg:py-32',
        standalone && 'min-h-dvh pt-36 lg:pt-44',
      )}
    >
      <AuroraBackdrop intensity={standalone ? 'strong' : 'light'} />
      <Container>
        <SectionHeading
          align="left"
          as={standalone ? 'h1' : 'h2'}
          eyebrow={saasCopy.eyebrow}
          title={saasCopy.title}
          titleId={TITLE_ID}
          description={saasCopy.description}
        />
        <Reveal className="mt-14">
          {solutions === null || solutions.length === 0 ? (
            <SaasNotice kind={solutions === null ? 'unavailable' : 'empty'} />
          ) : (
            <SaasShowcase solutions={solutions}>{children}</SaasShowcase>
          )}
        </Reveal>
      </Container>
    </section>
  );
}

type SaasShowcaseProps = Pick<SaasSectionProps, 'children'> & {
  readonly solutions: readonly SaasSolution[];
};

/** Una tarjeta por solución; el detalle completo está en `/saas/<código>`. */
function SaasShowcase({ solutions, children }: SaasShowcaseProps) {
  return (
    <div className="flex flex-col gap-8">
      <ul className="grid gap-5 lg:grid-cols-2">
        {solutions.map((solution) => (
          <li key={solution.id}>
            <SaasSolutionCard
              solution={solution}
              modulesTitle={saasCopy.modulesTitle}
              href={`${ROUTES.saas}/${solution.id}`}
            />
          </li>
        ))}
      </ul>
      {children}
    </div>
  );
}
