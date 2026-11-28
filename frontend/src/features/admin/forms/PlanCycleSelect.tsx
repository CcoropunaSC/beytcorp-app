'use client';

import { get, useFormContext } from 'react-hook-form';
import { Select } from '@/components/ui/input/Select';
import { CYCLE_LABELS, money } from '@/features/app/format';
import type { PlanResponse } from '@/lib/central/types';

type Errors = Record<string, string> | undefined;

/** Ciclo controlado por el formulario; `locked` lo fija (se envía igual, con un campo oculto). */
export type CycleControl = {
  value: string;
  onChange: (cycle: string) => void;
  locked?: boolean;
  hint?: string;
};

function ControlledCycleSelect({
  id,
  options,
  error,
  control,
}: {
  id: string;
  options: { value: string; label: string }[];
  error?: string;
  control: CycleControl;
}) {
  return (
    <div className="flex flex-col gap-1">
      <Select
        id={id}
        name={control.locked ? undefined : 'billing_cycle'}
        label="Ciclo de cobro"
        value={control.value}
        onChange={(event) => control.onChange(event.target.value)}
        disabled={control.locked}
        options={options}
        error={error}
      />
      {control.locked ? <input type="hidden" name="billing_cycle" value={control.value} /> : null}
      {control.hint ? <p className="text-xs text-muted">{control.hint}</p> : null}
    </div>
  );
}

function CycleSelect({
  id,
  plan,
  defaultCycle,
  error,
  control,
}: {
  id: string;
  plan: PlanResponse;
  defaultCycle?: string | null;
  error?: string;
  control?: CycleControl;
}) {
  const offered = plan.prices.some((p) => p.billing_cycle === defaultCycle);
  const options = plan.prices.map((p) => ({
    value: p.billing_cycle,
    label: `${CYCLE_LABELS[p.billing_cycle]} · ${money(p.price, plan.currency)}`,
  }));
  if (control)
    return <ControlledCycleSelect id={id} options={options} error={error} control={control} />;
  return (
    <Select
      key={plan.id}
      id={id}
      name="billing_cycle"
      label="Ciclo de cobro"
      defaultValue={offered ? (defaultCycle ?? undefined) : undefined}
      options={options}
      error={error}
    />
  );
}

type Props = {
  idPrefix: string;
  plans: PlanResponse[];
  planId: string;
  onPlanChange: (id: string) => void;
  showCycle?: boolean;
  /** Ciclo preseleccionado si el plan lo ofrece (p. ej. el actual del cliente). */
  defaultCycle?: string | null;
  /** Ciclo controlado (p. ej. para cotizar al cambiarlo). */
  cycle?: CycleControl;
  /** Texto bajo el plan (p. ej. si es subida o bajada). */
  planHint?: string;
};

/** Errores de la central para plan y ciclo, si el selector está dentro de un formulario validado. */
function useServerErrors(): Errors {
  const context = useFormContext();
  const errors = context?.formState.errors;
  if (!errors) return undefined;
  const pick = (name: string) => (get(errors, name) as { message?: string } | undefined)?.message;
  return { plan_id: pick('plan_id') ?? '', billing_cycle: pick('billing_cycle') ?? '' };
}

/** Selector de plan y del ciclo de cobro del plan elegido (con su precio). */
export function PlanCycleSelect({
  idPrefix,
  plans,
  planId,
  onPlanChange,
  showCycle = true,
  defaultCycle,
  cycle,
  planHint,
}: Props) {
  const errors = useServerErrors();
  const plan = plans.find((p) => p.id === planId) ?? plans[0];
  return (
    <>
      <div className="flex flex-col gap-1">
        <Select
          id={`${idPrefix}-plan`}
          name="plan_id"
          label="Plan"
          value={plan?.id ?? ''}
          onChange={(event) => onPlanChange(event.target.value)}
          options={plans.map((p) => ({ value: p.id, label: p.name }))}
          error={errors?.plan_id || undefined}
        />
        {planHint ? <p className="text-xs text-muted">{planHint}</p> : null}
      </div>
      {plan && showCycle ? (
        <CycleSelect
          id={`${idPrefix}-cycle`}
          plan={plan}
          defaultCycle={defaultCycle}
          error={errors?.billing_cycle || undefined}
          control={cycle}
        />
      ) : null}
    </>
  );
}
