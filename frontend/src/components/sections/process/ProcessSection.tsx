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

/** Línea de tiempo: vertical en móvil y horizontal en escritorio, con marcadores sobre una línea fina. */
export function ProcessSection({ id, content }: ProcessSectionProps) {
  return (
    <section id={id} aria-labelledby={TITLE_ID} className="bg-canvas-alt py-20 lg:py-28">
      <Container>
        <SectionHeading
          index={2}
          align="left"
          eyebrow={content.eyebrow}
          title={content.title}
          titleId={TITLE_ID}
          description={content.description}
        />
        <Reveal className="mt-14">
          <ol className="grid gap-0 lg:grid-cols-5 lg:gap-6">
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
