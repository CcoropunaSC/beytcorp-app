import Link from 'next/link';
import { DataTable } from '@/components/app/DataTable';
import { Facts, PageHeader, Panel } from '@/components/app/Panel';
import { Status } from '@/components/app/Status';
import { WhatsAppLink } from '@/features/contact/WhatsAppLink';
import {
  cycleOrTrial,
  date,
  PERIOD_STATUS_LABELS,
  periodAmount,
  periodPayment,
  STATE_LABELS,
} from '@/features/app/format';
import { AccessPanel, renewMessage } from '@/features/portal/AccessPanel';
import { STATE_TONES } from '@/features/portal/TenancyCard';
import { central } from '@/lib/central/client';
import type { SubscriptionResponse, TenancyResponse } from '@/lib/central/types';

/** Plan, periodo y pago del periodo vigente; lo programado solo si existe. */
function CurrentPanel({ tenancy }: { tenancy: TenancyResponse }) {
  const sub = tenancy.subscription;
  if (!sub) {
    return (
      <Panel title="Suscripción vigente">
        <p className="text-sm text-body">
          No tienes una suscripción vigente.{' '}
          <WhatsAppLink message={renewMessage(tenancy.product_name)}>
            Escríbenos por WhatsApp
          </WhatsAppLink>{' '}
          para renovarla; tu información se conserva.
        </p>
      </Panel>
    );
  }
  const next = tenancy.scheduled;
  return (
    <Panel title="Suscripción vigente">
      <Facts
        items={[
          ['Plan', `${sub.plan_name} · ${cycleOrTrial(sub.billing_cycle, sub.is_trial)}`],
          ['Periodo', `${date(sub.starts_on)} al ${date(sub.ends_on)}`],
          ['Pagado', periodAmount(sub)],
          ...(next
            ? ([['Siguiente periodo', `${next.plan_name} desde el ${date(next.starts_on)}`]] as [
                string,
                string,
              ][])
            : []),
        ]}
      />
    </Panel>
  );
}

function HistoryPanel({ history }: { history: SubscriptionResponse[] }) {
  return (
    <Panel title="Historial de periodos y pagos" className="mt-6">
      <DataTable
        rows={history}
        rowKey={(row) => row.id}
        empty="Sin periodos registrados."
        caption="Historial de periodos y pagos"
        columns={[
          {
            header: 'Plan',
            cell: (r) => `${r.plan_name} · ${cycleOrTrial(r.billing_cycle, r.is_trial)}`,
          },
          { header: 'Periodo', cell: (r) => `${date(r.starts_on)} – ${date(r.ends_on)}` },
          {
            header: 'Estado',
            cell: (r) => PERIOD_STATUS_LABELS[r.status],
          },
          { header: 'Pago', cell: periodPayment },
          { header: 'Monto', align: 'right', cell: periodAmount },
        ]}
      />
    </Panel>
  );
}

/** El consumo y los límites del plan se ven en cada SaaS, no en la central. */
function UsagePanel({ tenancy }: { tenancy: TenancyResponse }) {
  return (
    <Panel title="Consumo del plan">
      <p className="text-sm text-body">
        Los límites de tu plan y lo que llevas usado se ven en {tenancy.product_name}.
      </p>
      {tenancy.app_url ? (
        <a
          href={tenancy.app_url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-block text-sm text-brand hover:underline"
        >
          Ir a la aplicación
        </a>
      ) : null}
    </Panel>
  );
}

export default async function TenancyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [tenancy, history] = await Promise.all([
    central<TenancyResponse>(`/portal/tenancies/${id}`),
    central<SubscriptionResponse[]>(`/portal/tenancies/${id}/subscriptions`),
  ]);
  return (
    <>
      <PageHeader
        title={tenancy.product_name}
        description={
          <>
            Para renovar o cambiar de plan,{' '}
            <WhatsAppLink message={renewMessage(tenancy.product_name)}>
              escríbenos por WhatsApp
            </WhatsAppLink>
            . Revisa la{' '}
            <Link href="/politica-de-suscripciones" className="text-brand hover:underline">
              política de suscripciones
            </Link>
            .
          </>
        }
        actions={<Status tone={STATE_TONES[tenancy.state]}>{STATE_LABELS[tenancy.state]}</Status>}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <CurrentPanel tenancy={tenancy} />
        <AccessPanel tenancy={tenancy} />
        <UsagePanel tenancy={tenancy} />
      </div>
      <HistoryPanel history={history} />
    </>
  );
}
