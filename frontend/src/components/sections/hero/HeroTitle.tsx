import { cn } from '@/lib/cn';
import type { TitleSegment } from '@/types/content';

export interface HeroTitleProps {
  readonly id: string;
  readonly segments: readonly TitleSegment[];
  readonly className?: string;
}

/** `h1` de la página: sans muy ajustada, con las palabras clave en el color de marca. */
export function HeroTitle({ id, segments, className }: HeroTitleProps) {
  return (
    <h1
      id={id}
      className={cn(
        'text-[2.75rem] leading-[0.98] font-semibold tracking-[-0.045em] text-balance text-ink sm:text-6xl lg:text-[5rem] xl:text-[5.5rem]',
        className,
      )}
    >
      {segments.map((segment) =>
        segment.highlight ? (
          <span key={segment.text} className="text-gradient">
            {segment.text}
          </span>
        ) : (
          segment.text
        ),
      )}
    </h1>
  );
}
