import { Container } from '@/components/ui/container/Container';
import { IconBadge } from '@/components/ui/icon-badge/IconBadge';
import { Reveal } from '@/components/ui/reveal/Reveal';
import { SectionHeading } from '@/components/ui/section-heading/SectionHeading';
import type { AboutContent, ProcessContent } from '@/types/content';
import { AboutProcess } from './AboutProcess';

export interface AboutSectionProps {
  readonly id: string;
  readonly content: AboutContent;
  /** Cómo trabajamos: se muestra dentro de Nosotros, después de los valores. */
  readonly process: ProcessContent;
}

const TITLE_ID = 'about-title';

/** Quiénes somos: encabezado, enfoque destacado como cita, valores en tarjetas y cómo trabajamos. */
export function AboutSection({ id, content, process }: AboutSectionProps) {
  return (
    <section id={id} aria-labelledby={TITLE_ID} className="bg-canvas py-24 lg:py-32">
      <Container>
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <SectionHeading
            align="left"
            eyebrow={content.eyebrow}
            title={content.title}
            titleId={TITLE_ID}
            description={content.description}
            className="lg:col-span-7"
          />
          <Reveal className="flex flex-col justify-end gap-6 lg:col-span-5">
            {content.paragraphs.map((paragraph) => (
              <p
                key={paragraph}
                className="border-l-2 border-primary-500 pl-6 font-display text-2xl leading-snug font-medium tracking-[-0.02em] text-pretty text-ink sm:text-[1.75rem]"
              >
                {paragraph}
              </p>
            ))}
          </Reveal>
        </div>
        <ValueList values={content.values} />
        <AboutProcess content={process} />
      </Container>
    </section>
  );
}

function ValueList({ values }: Pick<AboutContent, 'values'>) {
  return (
    <ul className="mt-16 grid gap-4 md:grid-cols-3 lg:mt-20 lg:gap-5">
      {values.map((value, index) => (
        <li key={value.id}>
          <Reveal
            delay={index * 0.08}
            className="group flex h-full flex-col gap-10 rounded-3xl border border-line bg-surface-1 p-7 shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-elevated sm:p-8"
          >
            <IconBadge icon={value.icon} tone={value.tone} size="lg" />
            <div>
              <h3 className="text-xl font-semibold tracking-tight text-ink">{value.title}</h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-body">{value.description}</p>
            </div>
          </Reveal>
        </li>
      ))}
    </ul>
  );
}
