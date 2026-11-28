'use client';

import CheckIcon from '@heroicons/react/20/solid/CheckIcon';
import { useId, useState } from 'react';
import { Button } from '@/components/ui/button/Button';
import { cn } from '@/lib/cn';
import { CycleToggle } from './PlanCycleToggle';
import {
  CYCLE_NAMES,
  type Cycle,
  defaultCycle,
  interestHref,
  interestMessage,
  planInCycle,
} from '@/features/catalog/plan-compare';
import type { SaasPlanSummary } from '@/types/content';

export interface SaasPlanListProps {
  readonly plans: readonly SaasPlanSummary[];
  /** A dónde lleva «Lo quiero» (formulario de contacto). */
  readonly ctaHref: string;
  /** Nombre de la solución, para el mensaje que precarga el formulario. */
  readonly solutionName: string;
}

const money = (currency: string, amount: number) =>
  new Intl.NumberFormat('es-PE', { style: 'currency', currency }).format(amount);

function PlanPrice({ plan, cycle }: { plan: SaasPlanSummary; cycle: Cycle }) {
  const view = planInCycle(plan, cycle);
  if (!view) return <p className="mt-3 text-sm text-muted">No se ofrece en este ciclo.</p>;
  return (
    <div className="mt-3">
      <p className="text-ink">
        <span className="text-3xl font-semibold tracking-tight">
          {money(plan.currency, view.price)}
        </span>{' '}
        <span className="text-sm text-body">{CYCLE_NAMES[cycle].per}</span>
      </p>
      {cycle !== 'monthly' ? (
        <p className="mt-1 text-xs text-body">
          Equivale a {money(plan.currency, view.monthlyEquivalent)} al mes
        </p>
      ) : null}
      {view.saving > 0 ? (
        <p className="mt-2 inline-flex rounded-full bg-signal-500/15 px-2.5 py-0.5 text-xs font-semibold text-brand">
          Ahorras {money(plan.currency, view.saving)} {CYCLE_NAMES[cycle].per}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Lo que incluye el plan y, al pie (para no desalinear los beneficios entre tarjetas), la
 * prueba gratis y «Lo quiero», que abre el formulario con el mensaje del plan ya escrito.
 */
function PlanBenefits({ plan, ctaHref }: { plan: SaasPlanSummary; ctaHref: string }) {
  return (
    <>
      {plan.highlights.length > 0 ? (
        <ul className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
          {plan.highlights.map((item) => (
            <li key={item} className="flex items-start gap-2 text-sm text-body">
              <CheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
              {item}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-auto flex flex-col gap-2 pt-5">
        {plan.trialDays > 0 ? (
          <p className="text-center text-xs font-medium text-brand">
            {plan.trialDays} días de prueba gratis
          </p>
        ) : null}
        <Button
          as="a"
          href={ctaHref}
          size="sm"
          variant={plan.featured ? 'primary' : 'secondary'}
          className="w-full justify-center"
        >
          Lo quiero
        </Button>
      </div>
    </>
  );
}

function PlanCard({
  plan,
  cycle,
  ctaHref,
  solutionName,
}: {
  plan: SaasPlanSummary;
  cycle: Cycle;
  ctaHref: string;
  solutionName: string;
}) {
  return (
    <li
      className={cn(
        'relative flex flex-col rounded-2xl border p-5',
        plan.featured ? 'border-primary-400/70 bg-primary-500/5 shadow-glow-sm' : 'border-line',
      )}
    >
      {plan.featured ? (
        <span className="absolute -top-3 left-5 rounded-full bg-primary-500 px-2.5 py-0.5 text-[0.6875rem] font-medium text-on-primary">
          Recomendado
        </span>
      ) : null}
      <p className="text-lg font-semibold text-ink">{plan.name}</p>
      <PlanPrice plan={plan} cycle={cycle} />
      <PlanBenefits
        plan={plan}
        ctaHref={interestHref(ctaHref, interestMessage(solutionName, plan, cycle))}
      />
    </li>
  );
}

/**
 * Comparador de planes de una solución: el mismo ciclo para todos (con el ahorro de los ciclos
 * largos), el precio, lo que incluye cada plan y un acceso directo al formulario.
 */
export function SaasPlanList({ plans, ctaHref, solutionName }: SaasPlanListProps) {
  const titleId = useId();
  const [cycle, setCycle] = useState<Cycle | undefined>(() => defaultCycle(plans));
  if (plans.length === 0 || !cycle) return null;
  return (
    <section aria-labelledby={titleId} className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h4
          id={titleId}
          className="font-mono text-xs font-medium tracking-[0.18em] text-muted uppercase"
        >
          Planes y precios
        </h4>
        <CycleToggle plans={plans} cycle={cycle} onChange={setCycle} />
      </div>
      <ul
        className={cn(
          'mt-6 grid gap-4 sm:grid-cols-2',
          plans.length >= 3 && 'lg:grid-cols-3',
          plans.length >= 4 && 'xl:grid-cols-4',
        )}
      >
        {plans.map((plan) => (
          <PlanCard
            key={plan.code}
            plan={plan}
            cycle={cycle}
            ctaHref={ctaHref}
            solutionName={solutionName}
          />
        ))}
      </ul>
    </section>
  );
}
