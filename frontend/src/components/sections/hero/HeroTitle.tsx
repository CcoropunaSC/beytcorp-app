import { cn } from '@/lib/cn';
import type { TitleSegment } from '@/types/content';

export interface HeroTitleProps {
  readonly id: string;
  readonly segments: readonly TitleSegment[];
  readonly className?: string;
}

/** `h1` de la página: tipografía grande y ajustada, con gradiente azul → verde en las palabras clave. */
export function HeroTitle({ id, segments, className }: HeroTitleProps) {
  return (
    <h1
      id={id}
      className={cn(
        'max-w-5xl text-4xl leading-[1.05] font-semibold tracking-tighter text-balance text-ink sm:text-6xl lg:text-7xl',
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
