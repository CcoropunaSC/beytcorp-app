import ArrowRightIcon from '@heroicons/react/24/outline/ArrowRightIcon';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge/Badge';
import { Button } from '@/components/ui/button/Button';
import { Card } from '@/components/ui/card/Card';
import type { SaasSolution } from '@/types/content';

export interface SaasSolutionCardProps {
  readonly solution: SaasSolution;
  /** Página de detalle (`/saas/<código>`). */
  readonly href: string;
}

/**
 * Tarjeta sencilla de una solución en `/saas`: tags, nombre y frase corta. Descripción, módulos,
 * capturas y planes están en su página de detalle.
 */
export function SaasSolutionCard({ solution, href }: SaasSolutionCardProps) {
  const { name, tagline, sector } = solution;
  return (
    <Card interactive className="group flex h-full flex-col gap-6 p-6 sm:p-9">
      <ul className="flex flex-wrap gap-2" aria-label="Tags">
        {sector.tags.map((tag) => (
          <li key={tag}>
            <Badge appearance="solid" tone={sector.tone} dot>
              {tag}
            </Badge>
          </li>
        ))}
      </ul>
      <div>
        <h2 className="text-3xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl">
          <Link href={href} className="focus-ring">
            {name}
          </Link>
        </h2>
        {tagline ? (
          <p className="mt-3 text-base leading-relaxed text-body sm:text-lg">{tagline}</p>
        ) : null}
      </div>
      <div className="mt-auto flex justify-end border-t border-line pt-6">
        <Button as="a" href={href} variant="contrast" aria-label={`Ver detalle de ${name}`}>
          Ver detalle
          <ArrowRightIcon
            aria-hidden="true"
            className="size-4 transition-transform group-hover/btn:translate-x-0.5"
          />
        </Button>
      </div>
    </Card>
  );
}
