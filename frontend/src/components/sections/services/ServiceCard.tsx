import { Card } from '@/components/ui/card/Card';
import { IconBadge } from '@/components/ui/icon-badge/IconBadge';
import type { ServiceItem } from '@/types/content';
import { ServiceLink } from './ServiceLink';

export interface ServiceCardProps {
  readonly item: ServiceItem;
  readonly linkLabel: string;
  /** Posición en la lista, que se muestra como índice. */
  readonly position: number;
}

/** Tarjeta de servicio: icono e índice, título, descripción, etiquetas y enlace. */
export function ServiceCard({ item, linkLabel, position }: ServiceCardProps) {
  return (
    <Card interactive className="group flex h-full flex-col gap-5 p-7 sm:p-8">
      <div className="flex items-start justify-between">
        <IconBadge icon={item.icon} tone={item.tone} size="lg" />
        <span
          aria-hidden="true"
          className="font-display text-sm font-medium text-muted tabular-nums"
        >
          {String(position).padStart(2, '0')}
        </span>
      </div>
      <h3 className="text-2xl leading-tight font-semibold tracking-[-0.025em] text-ink">
        {item.title}
      </h3>
      <p className="text-[0.9375rem] leading-relaxed text-body">{item.description}</p>
      <ul className="flex flex-wrap gap-2" aria-label="Incluye">
        {item.tags.map((tag) => (
          <li
            key={tag}
            className="rounded-full border border-line bg-surface-2 px-3 py-1 text-xs font-medium text-body"
          >
            {tag}
          </li>
        ))}
      </ul>
      <ServiceLink href={item.href} label={linkLabel} title={item.title} />
    </Card>
  );
}
