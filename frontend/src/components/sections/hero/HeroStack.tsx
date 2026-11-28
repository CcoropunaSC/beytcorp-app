export interface HeroStackProps {
  readonly items: readonly string[];
}

/** Marquesina con las tecnologías con las que trabajamos (solo texto). */
export function HeroStack({ items }: HeroStackProps) {
  return (
    <div className="border-y border-line bg-canvas-alt/60">
      <div className="mx-auto flex max-w-7xl items-center gap-8 px-6 py-5 lg:px-8">
        <p className="shrink-0 font-mono text-xs tracking-[0.18em] text-muted uppercase">
          Trabajamos con
        </p>
        <div className="relative flex-1 overflow-hidden mask-fade-x">
          <ul
            aria-label="Tecnologías con las que trabajamos"
            className="flex w-max motion-safe:animate-marquee"
          >
            {[...items, ...items].map((item, i) => (
              <li
                key={`${item}-${i < items.length ? 'a' : 'b'}`}
                aria-hidden={i >= items.length ? true : undefined}
                className="pr-10 font-mono text-sm whitespace-nowrap text-body"
              >
                <span aria-hidden="true" className="mr-2 text-primary-400">
                  •
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
