'use client';

import CheckIcon from '@heroicons/react/20/solid/CheckIcon';
import InformationCircleIcon from '@heroicons/react/20/solid/InformationCircleIcon';
import { useId, useState } from 'react';
import { Tooltip } from '@/components/app/Tooltip';
import { Button } from '@/components/ui/button/Button';
import { WhatsAppIcon } from '@/components/ui/whatsapp/WhatsAppIcon';
import { whatsappLink } from '@/lib/contact';
import { cn } from '@/lib/cn';
import { CycleToggle } from './PlanCycleToggle';
import {
  CYCLE_NAMES,
  type Cycle,
  defaultCycle,
  interestMessage,
  planInCycle,
} from '@/features/catalog/plan-compare';
import type { PlanBenefit, SaasPlanSummary } from '@/types/content';

export interface SaasPlanListProps {
  readonly plans: readonly SaasPlanSummary[];
  /** Nombre de la solución, para el mensaje prellenado de WhatsApp. */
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
        <span className="font-display text-4xl font-semibold tracking-[-0.04em]">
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
        <p className="mt-3 inline-flex rounded-full bg-signal-500/15 px-2.5 py-0.5 text-xs font-semibold text-signal">
          Ahorras {money(plan.currency, view.saving)} {CYCLE_NAMES[cycle].per}
        </p>
      ) : null}
    </div>
  );
}

/** Etiqueta y, si tiene ayuda, un ícono que la muestra en un tooltip (cursor, teclado o toque). */
function BenefitLabel({ item }: { item: PlanBenefit }) {
  if (!item.hint) return <span>{item.label}</span>;
  return (
    <span className="inline-flex items-center gap-1">
      {item.label}
      <Tooltip content={item.hint} align="start">
        <InformationCircleIcon aria-hidden="true" className="size-4 text-muted" />
        <span className="sr-only">Más información sobre {item.label}</span>
      </Tooltip>
    </span>
  );
}

/** `Etiqueta (ayuda): valor`: la etiqueta a la izquierda y el valor resaltado a la derecha. */
function Benefit({ item }: { item: PlanBenefit }) {
  if (!item.value) return <BenefitLabel item={item} />;
  return (
    <span className="flex flex-1 items-baseline justify-between gap-3">
      <BenefitLabel item={item} />
      <span className="text-right font-semibold text-ink tabular-nums">{item.value}</span>
    </span>
  );
}

/**
 * Lo que incluye el plan y, al pie (para no desalinear los beneficios entre tarjetas), la
 * prueba gratis y «Lo quiero», que abre WhatsApp con el mensaje del plan ya escrito.
 */
function PlanBenefits({ plan, ctaHref }: { plan: SaasPlanSummary; ctaHref: string }) {
  return (
    <>
      {plan.highlights.length > 0 ? (
        <ul className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
          {plan.highlights.map((item, index) => (
            <li key={`${index}-${item.label}`} className="flex items-start gap-2 text-sm text-body">
              <CheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-signal" />
              <Benefit item={item} />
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
          target="_blank"
          rel="noopener noreferrer"
          size="sm"
          variant={plan.featured ? 'success' : 'secondary'}
          className="w-full justify-center"
        >
          <WhatsAppIcon aria-hidden="true" className="size-4" />
          Lo quiero
        </Button>
      </div>
    </>
  );
}

function PlanCard({
  plan,
  cycle,
  solutionName,
}: {
  plan: SaasPlanSummary;
  cycle: Cycle;
  solutionName: string;
}) {
  return (
    <li
      className={cn(
        'relative flex flex-col rounded-3xl border p-6',
        plan.featured
          ? 'border-transparent bg-carbon-900 theme-dark shadow-elevated'
          : 'border-line bg-surface-1',
      )}
    >
      {plan.featured ? (
        <span className="absolute -top-3 left-6 rounded-full bg-lime-300 px-3 py-0.5 text-xs font-semibold text-carbon-950">
          Recomendado
        </span>
      ) : null}
      <p className="text-lg font-semibold text-ink">{plan.name}</p>
      <PlanPrice plan={plan} cycle={cycle} />
      <PlanBenefits
        plan={plan}
        ctaHref={whatsappLink(interestMessage(solutionName, plan, cycle))}
      />
    </li>
  );
}

/**
 * Comparador de planes de una solución: el mismo ciclo para todos (con el ahorro de los ciclos
 * largos), el precio, lo que incluye cada plan y un acceso directo a WhatsApp.
 */
export function SaasPlanList({ plans, solutionName }: SaasPlanListProps) {
  const titleId = useId();
  const [cycle, setCycle] = useState<Cycle | undefined>(() => defaultCycle(plans));
  if (plans.length === 0 || !cycle) return null;
  return (
    <section aria-labelledby={titleId} className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h4
          id={titleId}
          className="text-[0.8125rem] font-medium tracking-[0.08em] text-muted uppercase"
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
          <PlanCard key={plan.code} plan={plan} cycle={cycle} solutionName={solutionName} />
        ))}
      </ul>
    </section>
  );
}
