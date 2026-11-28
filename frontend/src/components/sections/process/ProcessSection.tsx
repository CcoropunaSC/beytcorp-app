import { AuroraBackdrop } from '@/components/ui/aurora-backdrop/AuroraBackdrop';
import { Container } from '@/components/ui/container/Container';
import { Reveal } from '@/components/ui/reveal/Reveal';
import { SectionHeading } from '@/components/ui/section-heading/SectionHeading';
import type { ProcessContent } from '@/types/content';
import { ProcessStepItem } from './ProcessStepItem';

export interface ProcessSectionProps {
  readonly id: string;
  readonly content: ProcessContent;
}

const TITLE_ID = 'process-title';

/** Proceso en tinta: lista vertical en móvil y cinco columnas en escritorio, con números grandes. */
export function ProcessSection({ id, content }: ProcessSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={TITLE_ID}
      className="relative isolate overflow-hidden bg-canvas py-24 theme-dark lg:py-32"
    >
      <AuroraBackdrop intensity="soft" />
      <Container>
        <SectionHeading
          index={2}
          align="left"
          eyebrow={content.eyebrow}
          title={content.title}
          titleId={TITLE_ID}
          description={content.description}
        />
        <Reveal className="mt-16 lg:mt-20">
          <ol className="grid lg:grid-cols-5">
            {content.steps.map((step, index) => (
              <ProcessStepItem
                key={step.id}
                position={index + 1}
                title={step.title}
                description={step.description}
                icon={step.icon}
                isLast={index === content.steps.length - 1}
              />
            ))}
          </ol>
        </Reveal>
      </Container>
    </section>
  );
}
