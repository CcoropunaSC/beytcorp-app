import type { ReactNode } from 'react';
import { Container } from '@/components/ui/container/Container';
import { AuroraBackdrop } from '@/components/ui/aurora-backdrop/AuroraBackdrop';
import { Reveal } from '@/components/ui/reveal/Reveal';
import { SectionHeading } from '@/components/ui/section-heading/SectionHeading';
import { cn } from '@/lib/cn';
import { ROUTES } from '@/lib/constants';
import type { SaasContent } from '@/types/content';
import { SaasSolutionCard } from './SaasSolutionCard';

export interface SaasSectionProps {
  readonly id: string;
  readonly content: SaasContent;
  /** Contenido adicional bajo el carrusel, sin modificar la sección. */
  readonly children?: ReactNode;
  /** Como página propia: título `h1` y espacio para la barra fija. */
  readonly standalone?: boolean;
}

const TITLE_ID = 'saas-title';

/** Soluciones SaaS: una tarjeta por solución (tags, descripción y módulos destacados). */
export function SaasSection({ id, content, children, standalone = false }: SaasSectionProps) {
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
          eyebrow={content.eyebrow}
          title={content.title}
          titleId={TITLE_ID}
          description={content.description}
        />
        <Reveal className="mt-14">
          <SaasShowcase content={content}>{children}</SaasShowcase>
        </Reveal>
      </Container>
    </section>
  );
}

type SaasShowcaseProps = Pick<SaasSectionProps, 'content' | 'children'>;

/** Una tarjeta por solución; el detalle completo está en `/saas/<código>`. */
function SaasShowcase({ content, children }: SaasShowcaseProps) {
  return (
    <div className="flex flex-col gap-8">
      <ul className="grid gap-5 lg:grid-cols-2">
        {content.solutions.map((solution) => (
          <li key={solution.id}>
            <SaasSolutionCard
              solution={solution}
              modulesTitle={content.modulesTitle}
              href={`${ROUTES.saas}/${solution.id}`}
            />
          </li>
        ))}
      </ul>
      {children}
    </div>
  );
}
