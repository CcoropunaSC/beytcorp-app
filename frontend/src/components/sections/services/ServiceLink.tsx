import ArrowUpRightIcon from '@heroicons/react/24/outline/ArrowUpRightIcon';

export interface ServiceLinkProps {
  readonly href: string;
  readonly label: string;
  /** Título del servicio, para el nombre accesible del enlace. */
  readonly title: string;
}

/** Enlace "Conocer más" de las tarjetas de servicio. */
export function ServiceLink({ href, label, title }: ServiceLinkProps) {
  return (
    <a
      href={href}
      className="mt-auto inline-flex items-center gap-1.5 self-start rounded-md pt-3 text-sm font-medium text-brand focus-ring transition-colors hover:text-ink"
    >
      {label}
      <span className="sr-only"> sobre {title}</span>
      <ArrowUpRightIcon
        aria-hidden="true"
        className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
      />
    </a>
  );
}
