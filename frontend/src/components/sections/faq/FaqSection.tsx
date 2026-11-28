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
    <section id={id} aria-labelledby={TITLE_ID} className="bg-canvas py-20 lg:py-28">
      <Container className="grid gap-12 lg:grid-cols-[2fr_3fr] lg:gap-16">
        <SectionHeading
          index={4}
          align="left"
          eyebrow={content.eyebrow}
          title={content.title}
          titleId={TITLE_ID}
          description={content.description}
          className="lg:sticky lg:top-28 lg:self-start"
        />
        <FaqAccordion items={content.items} />
      </Container>
    </section>
  );
}
