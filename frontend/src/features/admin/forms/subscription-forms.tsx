'use client';

import { useState } from 'react';
import { ValidatedForm } from '@/components/app/ValidatedForm';
import type { PlanResponse } from '@/lib/central/types';
import { subscriptionAction } from '../actions';
import { paymentDefaults, paymentSchema } from '../schemas/payment';
import { todayLima } from '@/lib/validation/fields';
import { PlanCycleSelect } from './PlanCycleSelect';
import { QuotePreview } from './QuotePreview';
import {
  type CurrentPeriod,
  cycleFor,
  eligiblePlans,
  keepsCycle,
  noPlansText,
  type Operation,
  planHint,
} from './subscription-rules';

export type { CurrentPeriod } from './subscription-rules';
import { PaymentFields, ReasonForm } from './shared';

type OpsProps = {
  tenancyId: string;
  plans: PlanResponse[];
  operation: Operation;
  current?: CurrentPeriod;
};

function useOpsChoice({ plans, operation, current }: OpsProps) {
  const choices = eligiblePlans(plans, operation, current);
  const fixedCycle = keepsCycle(operation, current);
  const cycleOf = (plan?: PlanResponse) =>
    fixedCycle ? (current?.cycle ?? '') : cycleFor(plan, current?.cycle);
  const initialPlan = choices[0];
  const [planId, setPlanId] = useState(initialPlan?.id ?? '');
  const [cycle, setCycle] = useState(cycleOf(initialPlan));
  const plan = choices.find((p) => p.id === planId) ?? choices[0];
  const choosePlan = (id: string) => {
    setPlanId(id);
    setCycle(cycleOf(choices.find((p) => p.id === id)));
  };
  return { choices, plan, cycle, setCycle, fixedCycle, choosePlan };
}

const UPGRADE_CYCLE_HINT = 'La subida conserva el ciclo actual; el ciclo cambia al renovar.';

const LABELS: Record<Operation, { success: string; submit: string }> = {
  renew: { success: 'Renovación registrada.', submit: 'Registrar renovación' },
  change: { success: 'Subida de plan registrada.', submit: 'Registrar subida' },
  downgrade: { success: 'Bajada de plan registrada.', submit: 'Registrar bajada' },
};

/**
 * Renovar, subir o bajar de plan con un pago recibido. Antes de registrar muestra la cotización
 * de la central (tipo, periodo, crédito y monto), que recalcula al cambiar el plan o el ciclo.
 */
export function SubscriptionOpsForm(props: OpsProps) {
  const { tenancyId, operation, current } = props;
  const { choices, plan, cycle, setCycle, fixedCycle, choosePlan } = useOpsChoice(props);
  if (!plan) return <p className="text-sm text-body">{noPlansText(operation, current)}</p>;
  return (
    <ValidatedForm
      schema={paymentSchema}
      action={subscriptionAction}
      defaultValues={paymentDefaults()}
      hidden={{ tenancy_id: tenancyId, operation }}
      success={LABELS[operation].success}
      submit={LABELS[operation].submit}
    >
      <PlanCycleSelect
        idPrefix={operation}
        plans={choices}
        planId={plan.id}
        onPlanChange={choosePlan}
        planHint={planHint(operation, plan, current)}
        cycle={{
          value: cycle,
          onChange: setCycle,
          locked: fixedCycle,
          hint: fixedCycle ? UPGRADE_CYCLE_HINT : undefined,
        }}
      />
      <QuotePreview
        request={{ tenancyId, operation, planId: plan.id, cycle }}
        today={todayLima()}
      />
      <PaymentFields />
    </ValidatedForm>
  );
}

/** Anular el último periodo con un motivo (BC-23). */
export function VoidPeriodForm({ tenancyId }: { tenancyId: string }) {
  return (
    <ReasonForm
      action={subscriptionAction}
      hidden={{ tenancy_id: tenancyId, operation: 'void-last' }}
      submit="Anular periodo"
      success="Periodo anulado. Registra el correcto si corresponde."
    />
  );
}
