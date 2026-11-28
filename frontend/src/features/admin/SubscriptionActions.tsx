import ArrowPathIcon from '@heroicons/react/24/outline/ArrowPathIcon';
import ArrowTrendingDownIcon from '@heroicons/react/24/outline/ArrowTrendingDownIcon';
import ArrowTrendingUpIcon from '@heroicons/react/24/outline/ArrowTrendingUpIcon';
import TrashIcon from '@heroicons/react/24/outline/TrashIcon';
import type { ReactNode } from 'react';
import { ModalForm } from '@/components/app/ModalForm';
import { date, money } from '@/features/app/format';
import type { PlanResponse, SubscriptionResponse, TenancyResponse } from '@/lib/central/types';
import {
  type CurrentPeriod,
  SubscriptionOpsForm,
  VoidPeriodForm,
} from './forms/subscription-forms';
import type { Operation, PeriodMoment } from './forms/subscription-rules';

/**
 * Anular el último periodo registrado por error (BC-23): queda «Anulado» con su motivo. Solo para el
 * periodo que la central marca como anulable (el último, hasta 3 días después de registrarlo).
 */
export function VoidPeriodButton({
  tenancyId,
  period,
}: {
  tenancyId: string;
  period: SubscriptionResponse;
}) {
  const amount = period.is_trial ? 'prueba sin cobro' : money(period.amount_due, period.currency);
  return (
    <ModalForm
      label="Anular"
      icon={<TrashIcon />}
      variant="ghost"
      title="Anular periodo registrado por error"
      description={`Se anula el periodo ${period.plan_name} del ${date(period.starts_on)} al ${date(period.ends_on)} (${amount}). Solo para un periodo registrado por error: se puede anular hasta el ${date(period.voidable_until)} (3 días después de registrarlo). No es una devolución. Si este periodo había cerrado el anterior y su gracia sigue corriendo, el anterior vuelve a regir. Queda en la consola como «Anulado» con el motivo (el cliente no lo ve en su portal); su pago no contará como cobrado.`}
    >
      <VoidPeriodForm tenancyId={tenancyId} />
    </ModalForm>
  );
}

/** Momento del periodo de referencia (decide fechas y si la subida conserva el ciclo). */
function momentOf(tenancy: TenancyResponse, period: SubscriptionResponse): PeriodMoment {
  if (!tenancy.subscription || tenancy.state === 'none') return 'ended';
  if (tenancy.state === 'grace') return 'grace';
  return period.is_trial ? 'trial' : 'current';
}

/**
 * Periodo de referencia con el orden de su plan: el vigente o, si ya venció, el último del
 * historial que no esté anulado (las tres acciones parten de su plan).
 */
function referencePeriod(
  tenancy: TenancyResponse,
  history: SubscriptionResponse[],
  plans: PlanResponse[],
): CurrentPeriod | undefined {
  const period = tenancy.subscription ?? history.find((h) => h.status !== 'voided');
  if (!period) return undefined;
  const plan = plans.find((p) => p.id === period.plan_id);
  return {
    planId: period.plan_id,
    cycle: period.billing_cycle,
    isTrial: period.is_trial,
    rank: plan?.rank ?? 0,
    endsOn: period.ends_on,
    moment: momentOf(tenancy, period),
  };
}

const SCHEDULED_REASON =
  'Ya hay un periodo programado. Si se registró por error, anúlalo en el historial.';

const ACTIONS: Record<
  Operation,
  { label: string; title: string; description: string; icon: ReactNode; primary?: boolean }
> = {
  renew: {
    label: 'Renovar',
    title: 'Renovar suscripción',
    description:
      'Nuevo periodo con el mismo plan; el ciclo se puede cambiar. Vigente: empieza al terminar el periodo. En gracia: cuenta desde el vencimiento. Suspendida: desde hoy.',
    icon: <ArrowPathIcon />,
    primary: true,
  },
  change: {
    label: 'Subir de plan',
    title: 'Subir de plan',
    description:
      'Solo planes superiores. Vigente: aplica hoy y conserva el vencimiento, pagando la diferencia. En prueba: empieza hoy. En gracia o suspendida: es una renovación con el plan superior.',
    icon: <ArrowTrendingUpIcon />,
  },
  downgrade: {
    label: 'Bajar de plan',
    title: 'Bajar de plan',
    description:
      'Solo planes inferiores. Se aplica en la renovación: el cliente conserva su plan hasta el fin del periodo y el inferior empieza después, al precio vigente.',
    icon: <ArrowTrendingDownIcon />,
  },
};

function OperationModal({
  operation,
  tenancyId,
  plans,
  current,
  blockedReason,
}: {
  operation: Operation;
  tenancyId: string;
  plans: PlanResponse[];
  current?: CurrentPeriod;
  blockedReason?: string;
}) {
  const action = ACTIONS[operation];
  return (
    <ModalForm
      disabledReason={blockedReason}
      label={action.label}
      icon={action.icon}
      variant={action.primary ? undefined : 'secondary'}
      title={action.title}
      description={action.description}
      wide
    >
      <SubscriptionOpsForm
        tenancyId={tenancyId}
        plans={plans}
        operation={operation}
        current={current}
      />
    </ModalForm>
  );
}

/** Renovar, subir de plan y bajar de plan, cada una en su modal y con su lógica. */
export function SubscriptionActions({
  tenancy,
  plans,
  history,
}: {
  tenancy: TenancyResponse;
  plans: PlanResponse[];
  history: SubscriptionResponse[];
}) {
  const blockedReason = tenancy.scheduled ? SCHEDULED_REASON : undefined;
  const current = referencePeriod(tenancy, history, plans);
  const operations: Operation[] = current ? ['renew', 'change', 'downgrade'] : ['renew'];
  return (
    <div className="flex flex-wrap items-center gap-2">
      {operations.map((operation) => (
        <OperationModal
          key={operation}
          operation={operation}
          tenancyId={tenancy.id}
          plans={plans}
          current={current}
          blockedReason={blockedReason}
        />
      ))}
    </div>
  );
}
