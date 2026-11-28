import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge/Badge';
import { Button } from '@/components/ui/button/Button';
import { WhatsAppIcon } from '@/components/ui/whatsapp/WhatsAppIcon';
import { quoteMessage } from '@/features/catalog/plan-compare';
import { whatsappLink } from '@/lib/contact';
import type { SaasSolution } from '@/types/content';
import { SaasModuleList } from './SaasModuleList';
import { SaasPlanList } from './SaasPlanList';
import { ScreenshotViewer } from './ScreenshotViewer';

export interface SaasSolutionDetailProps {
  readonly solution: SaasSolution;
  readonly modulesTitle: string;
  /** Acciones junto al título (p. ej. compartir). */
  readonly actions?: ReactNode;
}

/** La solución no publica precios: invita a cotizar por WhatsApp. */
function QuoteInvite({ name }: { name: string }) {
  return (
    <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-line p-5 sm:flex-row sm:items-center">
      <div>
        <p className="font-semibold text-ink">Planes a la medida de tu empresa</p>
        <p className="mt-1 text-sm text-body">
          Cuéntanos qué necesitas y te enviamos una propuesta de {name}.
        </p>
      </div>
      <Button
        as="a"
        href={whatsappLink(quoteMessage(name))}
        target="_blank"
        rel="noopener noreferrer"
        size="sm"
      >
        <WhatsAppIcon aria-hidden="true" className="size-4" />
        Cotiza esta solución
      </Button>
    </div>
  );
}

/** Planes debajo de la solución, a todo el ancho para compararlos (u oferta a medida). */
function SolutionPlans({ solution }: Pick<SaasSolutionDetailProps, 'solution'>) {
  if (solution.showPlans === false) return <QuoteInvite name={solution.name} />;
  if (!solution.plans?.length) return null;
  return <SaasPlanList plans={solution.plans} solutionName={solution.name} />;
}

/** Tags, nombre (h1), descripción y acciones (columna derecha, junto a las capturas). */
function SolutionInfo({
  solution,
  actions,
}: Pick<SaasSolutionDetailProps, 'solution' | 'actions'>) {
  const { name, description, sector } = solution;
  return (
    <div className="flex flex-col items-start gap-5 lg:col-span-5">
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
        <h1 className="text-4xl font-semibold tracking-[-0.04em] text-ink sm:text-5xl">{name}</h1>
        <p className="mt-3 text-base leading-relaxed text-body sm:text-lg">{description}</p>
      </div>
      {actions}
    </div>
  );
}

/**
 * Detalle completo de una solución (`/saas/<código>`): capturas con tags, nombre y descripción;
 * después, en secciones propias, todos los módulos y el comparador de planes (u oferta a medida).
 */
export function SaasSolutionDetail({ solution, modulesTitle, actions }: SaasSolutionDetailProps) {
  const { name, screenshots } = solution;
  return (
    <article className="flex flex-col gap-10">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
        <div className="lg:col-span-7">
          {screenshots.length > 0 ? (
            <ScreenshotViewer screenshots={screenshots} />
          ) : (
            <div className="flex aspect-[16/10] items-center justify-center rounded-2xl border border-dashed border-line-strong bg-surface-2 p-8 text-center">
              <p className="text-sm text-body">Pronto verás aquí capturas de {name}.</p>
            </div>
          )}
        </div>
        <SolutionInfo solution={solution} actions={actions} />
      </div>
      {solution.modules.length > 0 ? (
        <div className="border-t border-line pt-10">
          <SaasModuleList
            title={modulesTitle}
            modules={solution.modules}
            tone={solution.sector.tone}
            columns={3}
          />
        </div>
      ) : null}
      <div className="border-t border-line pt-10">
        <SolutionPlans solution={solution} />
      </div>
    </article>
  );
}
