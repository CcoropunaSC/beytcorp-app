import EyeIcon from '@heroicons/react/24/outline/EyeIcon';
import Link from 'next/link';
import { type Column, DataTable } from '@/components/app/DataTable';
import { LinkButton } from '@/components/app/LinkButton';
import { actionsColumn } from '@/components/app/RowActions';
import { PageHeader } from '@/components/app/Panel';
import { TenancyState } from '@/features/admin/TenancyState';
import { cycleOrTrial, date } from '@/features/app/format';
import { central } from '@/lib/central/client';
import type { Page, TenancyListItem } from '@/lib/central/types';

const COLUMNS: Column<TenancyListItem>[] = [
  {
    header: 'Cliente',
    cell: (t) => (
      <Link
        href={`/admin/suscripciones/${t.id}`}
        className="font-medium text-brand hover:underline"
      >
        {t.customer_name}
      </Link>
    ),
  },
  { header: 'SaaS', cell: (t) => t.product_name },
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

export default async function TenanciesPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  const { state } = await searchParams;
  const rows = await central<Page<TenancyListItem>>('/admin/tenancies', {
    query: { state, page_size: 100, sort: 'ends_on' },
  });
  return (
    <>
      <PageHeader
        title="Suscripciones"
        description="Cada cliente en cada SaaS, con su plan y vigencia. Ordenadas por vencimiento."
      />
      <DataTable
        rows={rows.items}
        rowKey={(t) => t.id}
        empty="No hay suscripciones."
        caption="Suscripciones"
        columns={COLUMNS}
      />
    </>
  );
}
