import type { HeroHighlight } from '@/types/content';

export interface HeroHighlightsProps {
  readonly items: readonly HeroHighlight[];
}

/** Capacidades clave bajo el hero, en columnas separadas por líneas finas. */
export function HeroHighlights({ items }: HeroHighlightsProps) {
  return (
    <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-4">
      {items.map(({ title, description, icon: Icon }) => (
        <li key={title} className="flex flex-col gap-3 bg-canvas p-5 lg:p-6">
          <Icon aria-hidden="true" className="size-6 text-brand" />
          <div>
            <p className="font-semibold text-ink">{title}</p>
            <p className="mt-0.5 text-sm text-body">{description}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
