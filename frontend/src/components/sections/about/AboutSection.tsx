import { Container } from '@/components/ui/container/Container';
import { AuroraBackdrop } from '@/components/ui/aurora-backdrop/AuroraBackdrop';
import { IconBadge } from '@/components/ui/icon-badge/IconBadge';
import { Reveal } from '@/components/ui/reveal/Reveal';
import { SectionHeading } from '@/components/ui/section-heading/SectionHeading';
import type { AboutContent } from '@/types/content';

export interface AboutSectionProps {
  readonly id: string;
  readonly content: AboutContent;
}

const TITLE_ID = 'about-title';

/** Misión, enfoque y valores de la consultora. */
export function AboutSection({ id, content }: AboutSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={TITLE_ID}
      className="relative isolate overflow-hidden bg-canvas py-20 theme-dark lg:py-28"
    >
      <AuroraBackdrop />
      <Container>
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <SectionHeading
            index={3}
            align="left"
            eyebrow={content.eyebrow}
            title={content.title}
            titleId={TITLE_ID}
            description={content.description}
          />
          <div className="flex flex-col gap-4 text-base leading-relaxed text-body lg:pt-12">
            {content.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </div>
        <ValueList values={content.values} />
      </Container>
    </section>
  );
}

function ValueList({ values }: Pick<AboutContent, 'values'>) {
  return (
    <ul className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3">
      {values.map((value, index) => (
        <li key={value.id} className="bg-canvas">
          <Reveal delay={index * 0.08} className="group flex h-full flex-col gap-4 p-7">
            <IconBadge icon={value.icon} tone={value.tone} />
            <h3 className="text-lg font-semibold text-ink">{value.title}</h3>
            <p className="text-sm leading-relaxed text-body sm:text-base">{value.description}</p>
          </Reveal>
        </li>
      ))}
    </ul>
  );
}
