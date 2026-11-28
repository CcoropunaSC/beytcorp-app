import Link from 'next/link';
import { DataTable } from '@/components/app/DataTable';
import { Facts, PageHeader, Panel } from '@/components/app/Panel';
import { Status } from '@/components/app/Status';
import { actionsColumn } from '@/components/app/RowActions';
import { SubscriptionActions, VoidPeriodButton } from '@/features/admin/SubscriptionActions';
import {
  cycleOrTrial,
  date,
  dateTime,
  PERIOD_STATUS_LABELS,
  periodAmount,
  periodPayment,
  STATE_LABELS,
} from '@/features/app/format';
import { STATE_TONES } from '@/features/portal/TenancyCard';
import { PeriodStatus } from '@/features/app/PeriodStatus';
import { central } from '@/lib/central/client';
import type {
  MeResponse,
  PlanResponse,
  SubscriptionResponse,
  TenancyResponse,
} from '@/lib/central/types';

function CurrentPanel({ tenancy }: { tenancy: TenancyResponse }) {
  const sub = tenancy.subscription;
  if (!sub) {
    return (
      <Panel title="Suscripción vigente">
        <p className="text-sm text-body">
          Sin suscripción vigente: el SaaS bloquea el acceso. Renueva para reactivarla.
        </p>
      </Panel>
    );
  }
  const scheduled: [string, string][] = tenancy.scheduled
    ? [
        [
          'Siguiente periodo',
          `${tenancy.scheduled.plan_name} desde el ${date(tenancy.scheduled.starts_on)}`,
        ],
      ]
    : [];
  return (
    <Panel title="Suscripción vigente">
      <Facts
        items={[
          ['Plan', `${sub.plan_name} · ${cycleOrTrial(sub.billing_cycle, sub.is_trial)}`],
          ['Periodo', `${date(sub.starts_on)} al ${date(sub.ends_on)}`],
          ...(tenancy.access_until && tenancy.access_until !== sub.ends_on
            ? ([['Acceso hasta', date(tenancy.access_until)]] as [string, string][])
            : []),
          ['Pagado', periodAmount(sub)],
          ...scheduled,
        ]}
      />
    </Panel>
  );
}

function ProvisioningPanel({ tenancy }: { tenancy: TenancyResponse }) {
  return (
    <Panel title="Conexión con el SaaS">
      <Facts
        items={[
          [
            'Cliente',
            <Link
              key="c"
              href={`/admin/clientes/${tenancy.customer_id}`}
              className="text-brand hover:underline"
            >
              {tenancy.customer_name}
            </Link>,
          ],
          [
            'Recibida por el SaaS',
            tenancy.provisioned_at
              ? dateTime(tenancy.provisioned_at)
              : 'Aún no: regístrala en la consola del SaaS con este id',
          ],
          [
            'Tenant id',
            <code key="t" className="font-mono text-xs break-all">
              {tenancy.id}
            </code>,
          ],
        ]}
      />
    </Panel>
  );
}

function HistoryTable({
  history,
  tenancyId,
  canEdit,
}: {
  history: SubscriptionResponse[];
  tenancyId: string;
  canEdit: boolean;
}) {
  return (
    <DataTable
      rows={history}
      rowKey={(r) => r.id}
      empty="Sin periodos."
      caption="Historial de periodos y pagos"
      columns={[
        {
          header: 'Plan',
          cell: (r) => `${r.plan_name} · ${cycleOrTrial(r.billing_cycle, r.is_trial)}`,
        },
        { header: 'Periodo', cell: (r) => `${date(r.starts_on)} – ${date(r.ends_on)}` },
        {
          header: 'Estado',
          cell: (r) => <PeriodStatus period={r} label={PERIOD_STATUS_LABELS[r.status]} />,
        },
        { header: 'Pago', cell: periodPayment },
        { header: 'Monto', align: 'right', cell: periodAmount },
        ...(canEdit
          ? [
              actionsColumn<SubscriptionResponse>((r) =>
                r.voidable ? <VoidPeriodButton tenancyId={tenancyId} period={r} /> : null,
              ),
            ]
          : []),
      ]}
    />
  );
}

export default async function AdminTenancyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [tenancy, history, me] = await Promise.all([
    central<TenancyResponse>(`/admin/tenancies/${id}`),
    central<SubscriptionResponse[]>(`/admin/tenancies/${id}/subscriptions`),
    central<MeResponse>('/auth/me'),
  ]);
  const plans = await central<PlanResponse[]>('/admin/plans', {
    query: { product_id: tenancy.product_id },
  });
  const canEdit = Boolean(me.permissions.subscriptions?.edit);
  const status = <Status tone={STATE_TONES[tenancy.state]}>{STATE_LABELS[tenancy.state]}</Status>;
  return (
    <>
      <PageHeader
        title={`${tenancy.customer_name} · ${tenancy.product_name}`}
        description={`Tenant ${tenancy.id} · licencia v${tenancy.license_version}`}
        actions={status}
      />
      {canEdit ? (
        <div className="mb-6">
          <SubscriptionActions tenancy={tenancy} plans={plans} history={history} />
        </div>
      ) : null}
      <div className="grid gap-6 lg:grid-cols-2">
        <CurrentPanel tenancy={tenancy} />
        <ProvisioningPanel tenancy={tenancy} />
      </div>
      <Panel title="Historial" className="mt-6">
        <HistoryTable history={history} tenancyId={tenancy.id} canEdit={canEdit} />
      </Panel>
    </>
  );
}
