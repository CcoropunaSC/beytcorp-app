import AdjustmentsHorizontalIcon from '@heroicons/react/24/outline/AdjustmentsHorizontalIcon';
import ArrowsRightLeftIcon from '@heroicons/react/24/outline/ArrowsRightLeftIcon';
import PhotoIcon from '@heroicons/react/24/outline/PhotoIcon';
import TagIcon from '@heroicons/react/24/outline/TagIcon';
import type { ReactNode } from 'react';
import { NavLink } from '@/components/app/NavLink';
import { PageHeader } from '@/components/app/Panel';
import { Status } from '@/components/app/Status';
import { getProduct } from '@/features/admin/catalog/get-product';
import { ProductStatusButton } from '@/features/admin/catalog/ProductStatusButton';

const STATUS = {
  draft: ['Borrador', 'info'],
  published: ['Publicado', 'ok'],
  retired: ['Retirado', 'off'],
} as const;

const TABS = [
  { path: '', label: 'Datos', icon: AdjustmentsHorizontalIcon },
  { path: '/contenido', label: 'Contenido web', icon: PhotoIcon },
  { path: '/planes', label: 'Planes', icon: TagIcon },
  { path: '/integracion', label: 'Integración', icon: ArrowsRightLeftIcon },
];

export default async function ProductLayout({
  params,
  children,
}: {
  params: Promise<{ id: string }>;
  children: ReactNode;
}) {
  const { id } = await params;
  const product = await getProduct(id);
  const [label, tone] = STATUS[product.status];
  const base = `/admin/catalogo/${id}`;
  return (
    <>
      <PageHeader
        title={product.name}
        description={product.tagline ?? ''}
        actions={
          <div className="flex items-center gap-3">
            <Status tone={tone}>{label}</Status>
            <ProductStatusButton product={product} />
          </div>
        }
      />
      <nav aria-label="Secciones del SaaS" className="mb-6 flex gap-1 overflow-x-auto">
        {TABS.map(({ path, label, icon: Icon }) => (
          <NavLink key={path} href={`${base}${path}`} exact={path === ''}>
            <Icon aria-hidden="true" className="size-4 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>
      {children}
    </>
  );
}
