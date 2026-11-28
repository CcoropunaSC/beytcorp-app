import CheckIcon from '@heroicons/react/20/solid/CheckIcon';
import { Badge } from '@/components/ui/badge/Badge';
import { Card } from '@/components/ui/card/Card';
import type { ServiceItem } from '@/types/content';
import { ServiceLink } from './ServiceLink';

export interface FeaturedServiceCardProps {
  readonly item: ServiceItem;
  readonly linkLabel: string;
}

/** Servicio protagonista en tinta: texto a la izquierda y capacidades con check lima a la derecha. */
export function FeaturedServiceCard({ item, linkLabel }: FeaturedServiceCardProps) {
  const Icon = item.icon;
  return (
    <Card
      variant="featured"
      interactive
      className="group grid h-full gap-10 p-7 sm:p-10 xl:grid-cols-[1.25fr_1fr] xl:items-end"
    >
      <div className="flex flex-col items-start gap-5">
        <div className="flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-lime-300 text-carbon-950 transition-transform duration-300 group-hover:-rotate-6">
            <Icon aria-hidden="true" className="size-6" />
          </span>
          <Badge size="lg" className="border-line bg-transparent text-body">
            Destacado
          </Badge>
        </div>
        <h3 className="text-3xl leading-[1.05] font-semibold tracking-[-0.035em] text-ink sm:text-[2.75rem]">
          {item.title}
        </h3>
        <p className="max-w-xl text-base leading-relaxed text-body sm:text-lg">
          {item.description}
        </p>
        <ServiceLink href={item.href} label={linkLabel} title={item.title} accent="lime" />
      </div>
      <ul className="flex flex-col divide-y divide-line border-y border-line" aria-label="Incluye">
        {item.tags.map((tag) => (
          <li key={tag} className="flex items-center gap-3 py-4 text-ink">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-lime-300 text-carbon-950">
              <CheckIcon aria-hidden="true" className="size-4" />
            </span>
            {tag}
          </li>
        ))}
      </ul>
    </Card>
  );
}
