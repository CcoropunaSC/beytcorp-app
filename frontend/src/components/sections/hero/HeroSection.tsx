import ArrowRightIcon from '@heroicons/react/24/outline/ArrowRightIcon';
import { Badge } from '@/components/ui/badge/Badge';
import { Button } from '@/components/ui/button/Button';
import { Container } from '@/components/ui/container/Container';
import { AuroraBackdrop } from '@/components/ui/aurora-backdrop/AuroraBackdrop';
import type { HeroContent } from '@/types/content';
import { HeroHighlights } from './HeroHighlights';
import { HeroStack } from './HeroStack';
import { HeroTitle } from './HeroTitle';

export interface HeroSectionProps {
  readonly id: string;
  readonly content: HeroContent;
}

const TITLE_ID = 'hero-title';

/** Portada centrada: propuesta de valor, CTAs, tecnologías y capacidades. */
export function HeroSection({ id, content }: HeroSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={TITLE_ID}
      className="relative isolate overflow-hidden bg-canvas theme-dark"
    >
      <AuroraBackdrop intensity="strong" />

      <Container className="flex flex-col items-center pt-25 pb-4 text-center lg:pt-30 lg:pb-10">
        {/* <Badge dot className="motion-safe:animate-fade-up">
          {content.eyebrow}
        </Badge> */}
        <HeroTitle id={TITLE_ID} segments={content.title} className="mt-6" />
        <p className="mt-6 max-w-2xl text-base leading-relaxed text-pretty text-body sm:text-lg">
          {content.subtitle}
        </p>
        <div className="mt-9 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Button as="a" href={content.primaryCta.href} size="lg">
            {content.primaryCta.label}
            <ArrowRightIcon aria-hidden="true" className="size-4" />
          </Button>
          <Button as="a" href={content.secondaryCta.href} size="lg" variant="secondary">
            {content.secondaryCta.label}
          </Button>
        </div>
      </Container>

      {/* <HeroStack items={content.stack} /> */}

      <Container className="py-2 lg:py-2">
        <HeroHighlights items={content.highlights} />
      </Container>
    </section>
  );
}
