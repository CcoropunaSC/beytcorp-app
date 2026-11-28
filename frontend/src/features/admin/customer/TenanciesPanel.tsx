import EyeIcon from '@heroicons/react/24/outline/EyeIcon';
import PlusIcon from '@heroicons/react/24/outline/PlusIcon';
import { type Column, DataTable } from '@/components/app/DataTable';
import { LinkButton } from '@/components/app/LinkButton';
import { ModalForm } from '@/components/app/ModalForm';
import { Panel } from '@/components/app/Panel';
import { actionsColumn } from '@/components/app/RowActions';
import { cycleOrTrial, date } from '@/features/app/format';
import type { TenancyListItem } from '@/lib/central/types';
import { type CatalogEntry, CreateTenancyForm } from '../forms/tenancy-form';
import { TenancyState } from '../TenancyState';

const COLUMNS: Column<TenancyListItem>[] = [
  { header: 'SaaS', cell: (t) => <span className="font-medium text-ink">{t.product_name}</span> },
  {
    header: 'Plan',
    cell: (t) =>
      t.plan_name ? `${t.plan_name} · ${cycleOrTrial(t.billing_cycle, t.is_trial)}` : '—',
  },
  { header: 'Fin', cell: (t) => date(t.ends_on) },
  { header: 'Vigencia', cell: (t) => <TenancyState state={t.state} /> },
  actionsColumn((t) => (
    <LinkButton href={`/admin/suscripciones/${t.id}`} icon={<EyeIcon />}>
      Ver suscripción
    </LinkButton>
  )),
];

/** Suscripciones del cliente y alta de una nueva (modal) con los SaaS que aún no tiene. */
export function TenanciesPanel({
  customerId,
  tenancies,
  catalog,
}: {
  customerId: string;
  tenancies: TenancyListItem[];
  catalog: CatalogEntry[];
}) {
  const action =
    catalog.length > 0 ? (
      <ModalForm
        label="Suscribir a un SaaS"
        icon={<PlusIcon />}
        title="Suscribir a un SaaS"
        description="Elige el SaaS, el plan y la modalidad. El SaaS recibe el alta; su equipo invita al administrador del cliente."
        wide
      >
        <CreateTenancyForm customerId={customerId} products={catalog} />
      </ModalForm>
    ) : null;
  return (
    <Panel title="Suscripciones" actions={action} className="mt-6">
      <DataTable
        rows={tenancies}
        rowKey={(t) => t.id}
        empty="Aún no tiene suscripciones."
        caption="Suscripciones"
        columns={COLUMNS}
      />
    </Panel>
  );
}
