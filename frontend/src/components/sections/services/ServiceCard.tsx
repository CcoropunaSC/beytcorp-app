import { Card } from '@/components/ui/card/Card';
import { IconBadge } from '@/components/ui/icon-badge/IconBadge';
import type { ServiceItem } from '@/types/content';
import { ServiceLink } from './ServiceLink';

export interface ServiceCardProps {
  readonly item: ServiceItem;
  readonly linkLabel: string;
}

/** Tarjeta de servicio: icono, título, descripción, etiquetas y enlace. */
export function ServiceCard({ item, linkLabel }: ServiceCardProps) {
  return (
    <Card interactive className="group flex h-full flex-col gap-4 p-7">
      <IconBadge icon={item.icon} tone={item.tone} size="lg" />
      <h3 className="text-xl font-semibold tracking-tight text-ink">{item.title}</h3>
      <p className="text-sm leading-relaxed text-body sm:text-base">{item.description}</p>
      <ul className="flex flex-wrap gap-2" aria-label="Incluye">
        {item.tags.map((tag) => (
          <li
            key={tag}
            className="rounded-md border border-line bg-surface-2 px-2.5 py-1 text-xs text-body"
          >
            {tag}
          </li>
        ))}
      </ul>
      <ServiceLink href={item.href} label={linkLabel} title={item.title} />
    </Card>
  );
}
