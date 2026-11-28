import ArrowRightIcon from '@heroicons/react/24/outline/ArrowRightIcon';
import { Button } from '@/components/ui/button/Button';
import { Container } from '@/components/ui/container/Container';
import { AuroraBackdrop } from '@/components/ui/aurora-backdrop/AuroraBackdrop';
import type { HeroContent } from '@/types/content';
import { HeroHighlights } from './HeroHighlights';
import { HeroTitle } from './HeroTitle';

export interface HeroSectionProps {
  readonly id: string;
  readonly content: HeroContent;
}

const TITLE_ID = 'hero-title';

/** Portada en dos columnas: propuesta de valor y CTAs a la izquierda, capacidades en mosaico. */
export function HeroSection({ id, content }: HeroSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={TITLE_ID}
      className="relative isolate overflow-hidden bg-canvas"
    >
      <AuroraBackdrop intensity="strong" />
      <Container className="grid gap-12 pt-32 pb-20 sm:pt-36 lg:grid-cols-12 lg:items-center lg:gap-10 lg:pt-44 lg:pb-28">
        <div className="lg:col-span-7">
          <HeroTitle
            id={TITLE_ID}
            segments={content.title}
            className="motion-safe:animate-fade-up"
          />
          <p className="mt-7 max-w-xl text-lg leading-relaxed text-pretty text-body motion-safe:animate-fade-up motion-safe:[animation-delay:0.08s] sm:text-xl">
            {content.subtitle}
          </p>
          <div className="mt-10 flex flex-col gap-3 motion-safe:animate-fade-up motion-safe:[animation-delay:0.16s] sm:flex-row">
            <Button as="a" href={content.primaryCta.href} size="lg">
              {content.primaryCta.label}
              <ArrowRightIcon
                aria-hidden="true"
                className="size-4 transition-transform group-hover/btn:translate-x-0.5"
              />
            </Button>
            <Button as="a" href={content.secondaryCta.href} size="lg" variant="secondary">
              {content.secondaryCta.label}
            </Button>
          </div>
        </div>
        <div className="lg:col-span-5">
          <HeroHighlights items={content.highlights} />
        </div>
      </Container>
    </section>
  );
}
