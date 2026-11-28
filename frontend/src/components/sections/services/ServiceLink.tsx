import ArrowUpRightIcon from '@heroicons/react/24/outline/ArrowUpRightIcon';
import { cn } from '@/lib/cn';

export interface ServiceLinkProps {
  readonly href: string;
  readonly label: string;
  /** Título del servicio, para el nombre accesible del enlace. */
  readonly title: string;
  /** `lima` para la tarjeta destacada en tinta. */
  readonly accent?: 'ink' | 'lime';
}

/** Enlace "Conocer más" de las tarjetas de servicio: texto y flecha en un círculo que gira. */
export function ServiceLink({ href, label, title, accent = 'ink' }: ServiceLinkProps) {
  return (
    <a
      href={href}
      className="mt-auto inline-flex items-center gap-3 self-start rounded-full pt-4 text-sm font-medium text-ink focus-ring"
    >
      <span
        className={cn(
          'flex size-9 items-center justify-center rounded-full transition-transform duration-300 group-hover:rotate-45',
          accent === 'lime' ? 'bg-lime-300 text-carbon-950' : 'bg-ink text-canvas',
        )}
      >
        <ArrowUpRightIcon aria-hidden="true" className="size-4" />
      </span>
      {label}
      <span className="sr-only"> sobre {title}</span>
    </a>
  );
}
