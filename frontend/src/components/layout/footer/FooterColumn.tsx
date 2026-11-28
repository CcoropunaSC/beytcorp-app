import type { ReactNode } from 'react';

export interface FooterColumnProps {
  readonly title: string;
  readonly children: ReactNode;
}

/** Columna del footer con título y lista de enlaces. */
export function FooterColumn({ title, children }: FooterColumnProps) {
  return (
    <div>
      <h2 className="font-mono text-xs font-medium tracking-[0.18em] text-muted uppercase">
        {title}
      </h2>
      <ul className="mt-4 flex flex-col gap-3">{children}</ul>
    </div>
  );
}
