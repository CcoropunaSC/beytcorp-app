import { Container } from '@/components/ui/container/Container';
import { SectionHeading } from '@/components/ui/section-heading/SectionHeading';
import type { FaqContent } from '@/types/content';
import { FaqAccordion } from './FaqAccordion';

export interface FaqSectionProps {
  readonly id: string;
  readonly content: FaqContent;
}

const TITLE_ID = 'faq-title';

/** Preguntas frecuentes: encabezado fijo a la izquierda y acordeón a la derecha. */
export function FaqSection({ id, content }: FaqSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={TITLE_ID}
      className="border-t border-line bg-canvas-alt py-24 lg:py-32"
    >
      <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
        <SectionHeading
          index={4}
          align="left"
          eyebrow={content.eyebrow}
          title={content.title}
          titleId={TITLE_ID}
          description={content.description}
          className="lg:sticky lg:top-28 lg:col-span-5 lg:self-start"
        />
        <div className="lg:col-span-7">
          <FaqAccordion items={content.items} />
        </div>
      </Container>
    </section>
  );
}
