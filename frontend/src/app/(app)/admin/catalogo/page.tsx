import Cog6ToothIcon from '@heroicons/react/24/outline/Cog6ToothIcon';
import PlusIcon from '@heroicons/react/24/outline/PlusIcon';
import Link from 'next/link';
import { type Column, DataTable } from '@/components/app/DataTable';
import { LinkButton } from '@/components/app/LinkButton';
import { ModalForm } from '@/components/app/ModalForm';
import { PageHeader } from '@/components/app/Panel';
import { actionsColumn } from '@/components/app/RowActions';
import { CreateProductForm } from '@/features/admin/forms/catalog-forms';
import { Status } from '@/components/app/Status';
import { central } from '@/lib/central/client';
import { formatTags } from '@/lib/tags';
import type { MeResponse, ProductResponse } from '@/lib/central/types';

const STATUS = {
  draft: ['Borrador', 'off'],
  published: ['Publicado', 'ok'],
  retired: ['Retirado', 'warn'],
} as const;

const COLUMNS: Column<ProductResponse>[] = [
  {
    header: 'SaaS',
    cell: (p) => (
      <Link href={`/admin/catalogo/${p.id}`} className="font-medium text-brand hover:underline">
        {p.name}
      </Link>
    ),
  },
  { header: 'Código', cell: (p) => <code className="font-mono text-xs">{p.code}</code> },
  { header: 'Tags', cell: (p) => (p.tags.length > 0 ? formatTags(p.tags) : '—') },
  {
    header: 'Estado',
    cell: (p) => <Status tone={STATUS[p.status][1]}>{STATUS[p.status][0]}</Status>,
  },
  actionsColumn((p) => (
    <LinkButton href={`/admin/catalogo/${p.id}`} icon={<Cog6ToothIcon />}>
      Gestionar
    </LinkButton>
  )),
];

const NEW_BUTTON = (
  <ModalForm
    label="Nuevo SaaS"
    icon={<PlusIcon />}
    title="Nuevo SaaS"
    description="Se crea como borrador. Después agrega sus planes y contenido, y publícalo."
    wide
  >
    <CreateProductForm />
  </ModalForm>
);

export default async function CatalogPage() {
  const [products, me] = await Promise.all([
    central<ProductResponse[]>('/admin/products'),
    central<MeResponse>('/auth/me'),
  ]);
  return (
    <>
      <PageHeader
        title="Catálogo y planes"
        description="SaaS de Beytcorp, sus planes e integración."
        actions={me.permissions.catalog?.edit ? NEW_BUTTON : null}
      />
      <DataTable
        rows={products}
        rowKey={(p) => p.id}
        empty="Aún no hay SaaS."
        caption="SaaS"
        columns={COLUMNS}
      />
    </>
  );
}
