import CheckIcon from '@heroicons/react/20/solid/CheckIcon';
import { Badge } from '@/components/ui/badge/Badge';
import { Card } from '@/components/ui/card/Card';
import { IconBadge } from '@/components/ui/icon-badge/IconBadge';
import type { ServiceItem } from '@/types/content';
import { ServiceLink } from './ServiceLink';

export interface FeaturedServiceCardProps {
  readonly item: ServiceItem;
  readonly linkLabel: string;
}

/** Servicio protagonista a todo el ancho: texto a la izquierda y capacidades a la derecha. */
export function FeaturedServiceCard({ item, linkLabel }: FeaturedServiceCardProps) {
  return (
    <Card
      variant="featured"
      interactive
      className="group grid h-full gap-8 p-7 sm:p-10 lg:grid-cols-[1.3fr_1fr] lg:items-center lg:gap-14"
    >
      <div className="flex flex-col items-start gap-5">
        <div className="flex items-center gap-4">
          <IconBadge icon={item.icon} tone={item.tone} size="lg" />
          <Badge size="sm">Destacado</Badge>
        </div>
        <h3 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{item.title}</h3>
        <p className="text-base leading-relaxed text-body sm:text-lg">{item.description}</p>
        <ServiceLink href={item.href} label={linkLabel} title={item.title} />
      </div>
      <ul className="flex flex-col gap-3" aria-label="Incluye">
        {item.tags.map((tag) => (
          <li
            key={tag}
            className="flex items-center gap-3 rounded-xl border border-line bg-surface-1/70 px-4 py-3.5 text-ink backdrop-blur-sm"
          >
            <span className="flex size-6 items-center justify-center rounded-full bg-primary-500 text-on-primary">
              <CheckIcon aria-hidden="true" className="size-4" />
            </span>
            {tag}
          </li>
        ))}
      </ul>
    </Card>
  );
}
