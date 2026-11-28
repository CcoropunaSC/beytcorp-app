import type { CSSProperties } from 'react';
import { cn } from '@/lib/cn';
import type { HeroHighlight } from '@/types/content';

export interface HeroHighlightsProps {
  readonly items: readonly HeroHighlight[];
}

/** Estilo de cada pieza del mosaico, en orden: tinta, lima, blanca y cobalto. */
const TILES = [
  'theme-dark bg-carbon-900 sm:row-span-2',
  'bg-lime-300 text-carbon-950 [--body:#3a4120] [--brand:#0b0e14] [--ink:#0b0e14]',
  'border border-line bg-surface-1',
  'surface-blue sm:col-span-2',
] as const;

/** Capacidades clave como mosaico (bento): piezas de distinto tono y tamaño que entran escalonadas. */
export function HeroHighlights({ items }: HeroHighlightsProps) {
  return (
    <ul className="grid grid-cols-2 gap-3 lg:gap-4">
      {items.map(({ title, description, icon: Icon }, index) => (
        <li
          key={title}
          style={{ animationDelay: `${0.15 + index * 0.08}s` } as CSSProperties}
          className={cn(
            'group flex min-h-36 flex-col justify-between gap-6 rounded-3xl p-5 motion-safe:animate-fade-up sm:min-h-40 sm:p-6',
            TILES[index % TILES.length],
          )}
        >
          <Icon
            aria-hidden="true"
            className="size-7 text-brand transition-transform duration-300 group-hover:-rotate-6"
          />
          <div>
            <p className="font-display text-lg leading-tight font-semibold tracking-tight text-ink sm:text-xl">
              {title}
            </p>
            <p className="mt-1 text-sm leading-snug text-body">{description}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
