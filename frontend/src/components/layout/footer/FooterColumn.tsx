import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface FooterColumnProps {
  readonly title: string;
  readonly children: ReactNode;
  readonly className?: string;
}

/** Columna del footer con título y lista de enlaces. */
export function FooterColumn({ title, children, className }: FooterColumnProps) {
  return (
    <div className={cn(className)}>
      <h2 className="text-[0.8125rem] font-medium tracking-[0.08em] text-muted uppercase">
        {title}
      </h2>
      <ul className="mt-5 flex flex-col gap-3">{children}</ul>
    </div>
  );
}
