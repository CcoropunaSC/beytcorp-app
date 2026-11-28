import EyeIcon from '@heroicons/react/24/outline/EyeIcon';
import PlusIcon from '@heroicons/react/24/outline/PlusIcon';
import Link from 'next/link';
import { type Column, DataTable } from '@/components/app/DataTable';
import { LinkButton } from '@/components/app/LinkButton';
import { ModalForm } from '@/components/app/ModalForm';
import { PageHeader } from '@/components/app/Panel';
import { actionsColumn } from '@/components/app/RowActions';
import { CreateCustomerForm } from '@/features/admin/forms/customer-forms';
import { date, taxIdText } from '@/features/app/format';
import { central } from '@/lib/central/client';
import type { CustomerListItem, Page } from '@/lib/central/types';

const COLUMNS: Column<CustomerListItem>[] = [
  {
    header: 'Cliente',
    cell: (c) => (
      <Link href={`/admin/clientes/${c.id}`} className="font-medium text-brand hover:underline">
        {c.display_name}
      </Link>
    ),
  },
  { header: 'Documento', cell: (c) => taxIdText(c.tax_id_type, c.tax_id) },
  { header: 'Suscripciones', cell: (c) => c.tenancy_count },
  { header: 'Alta', cell: (c) => date(c.created_at) },
  actionsColumn((c) => (
    <LinkButton href={`/admin/clientes/${c.id}`} icon={<EyeIcon />}>
      Ver detalle
    </LinkButton>
  )),
];

function SearchForm({ value }: { value?: string }) {
  return (
    <form className="mb-4 flex gap-2" role="search">
      <label htmlFor="q" className="sr-only">
        Buscar
      </label>
      <input
        id="q"
        name="q"
        defaultValue={value}
        placeholder="Razón social, nombre comercial o documento"
        className="h-10 w-full max-w-md rounded-lg border border-line bg-surface-2 px-3 text-sm text-ink"
      />
      <button
        type="submit"
        className="rounded-lg border border-line-strong px-4 text-sm text-ink focus-ring"
      >
        Buscar
      </button>
    </form>
  );
}

const NEW_BUTTON = (
  <ModalForm
    label="Nuevo cliente"
    icon={<PlusIcon />}
    title="Nuevo cliente"
    description="Organización que contratará SaaS de Beytcorp. Luego, en su ficha, crea su administrador del portal."
    wide
  >
    <CreateCustomerForm />
  </ModalForm>
);

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const customers = await central<Page<CustomerListItem>>('/admin/customers', {
    query: { search: q && q.length >= 2 ? q : undefined, page_size: 100 },
  });
  return (
    <>
      <PageHeader
        title="Clientes"
        description="Organizaciones que contratan SaaS de Beytcorp."
        actions={NEW_BUTTON}
      />
      <SearchForm value={q} />
      <DataTable
        rows={customers.items}
        rowKey={(c) => c.id}
        empty="No hay clientes con esa búsqueda."
        caption="Clientes"
        columns={COLUMNS}
      />
    </>
  );
}
