import ArrowRightIcon from '@heroicons/react/24/outline/ArrowRightIcon';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge/Badge';
import { Button } from '@/components/ui/button/Button';
import { Card } from '@/components/ui/card/Card';
import type { SaasSolution } from '@/types/content';
import { SaasModuleList } from './SaasModuleList';

/** Módulos destacados que muestra la tarjeta; el resto se ve en el detalle. */
export const CARD_MODULES = 4;

export interface SaasSolutionCardProps {
  readonly solution: SaasSolution;
  readonly modulesTitle: string;
  /** Página de detalle (`/saas/<código>`). */
  readonly href: string;
}

/** Qué más trae el detalle y el enlace para verlo. */
function CardFooter({ name, href, more }: { name: string; href: string; more: number }) {
  return (
    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
      <p className="text-sm text-muted">
        {more > 0 ? `+${more} módulos más, capturas y planes` : 'Capturas y planes'}
      </p>
      <Button as="a" href={href} aria-label={`Ver detalle de ${name}`}>
        Ver detalle
        <ArrowRightIcon aria-hidden="true" className="size-4" />
      </Button>
    </div>
  );
}

/**
 * Tarjeta de una solución en `/saas`: tags, nombre, descripción y hasta 4 módulos destacados.
 * Capturas, planes y todos los módulos están en su página de detalle.
 */
export function SaasSolutionCard({ solution, modulesTitle, href }: SaasSolutionCardProps) {
  const { name, description, sector, modules } = solution;
  const more = modules.length - CARD_MODULES;
  return (
    <Card variant="elevated" className="flex h-full flex-col gap-6 p-6 sm:p-8">
      <ul className="flex flex-wrap gap-2" aria-label="Tags">
        {sector.tags.map((tag) => (
          <li key={tag}>
            <Badge appearance="solid" tone={sector.tone} size="lg" dot>
              {tag}
            </Badge>
          </li>
        ))}
      </ul>
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          <Link href={href} className="focus-ring hover:underline">
            {name}
          </Link>
        </h2>
        <p className="mt-2 text-base leading-relaxed text-body">{description}</p>
      </div>
      <SaasModuleList
        title={modulesTitle}
        modules={modules.slice(0, CARD_MODULES)}
        tone={sector.tone}
      />
      <CardFooter name={name} href={href} more={more} />
    </Card>
  );
}
