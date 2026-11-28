import { Facts, PageHeader, Panel } from '@/components/app/Panel';
import { CustomerHeaderActions } from '@/features/admin/customer/CustomerHeaderActions';
import { TenanciesPanel } from '@/features/admin/customer/TenanciesPanel';
import { PortalAdminPanel } from '@/features/admin/customer/PortalAdminPanel';
import type { CatalogEntry } from '@/features/admin/forms/tenancy-form';
import { dateTime, taxIdText } from '@/features/app/format';
import { central } from '@/lib/central/client';
import type {
  CustomerDetail,
  MeResponse,
  Page,
  PlanResponse,
  ProductDetail,
  ProductResponse,
  TenancyListItem,
  UserResponse,
} from '@/lib/central/types';

/** SaaS que el cliente aún no tiene, con sus planes activos (para el alta de una tenencia). */
async function availableCatalog(taken: Set<string>): Promise<CatalogEntry[]> {
  const products = (await central<ProductResponse[]>('/admin/products')).filter(
    (p) => p.status !== 'retired' && !taken.has(p.id),
  );
  const entries = await Promise.all(
    products.map(async (p) => ({
      product: await central<ProductDetail>(`/admin/products/${p.id}`),
      plans: await central<PlanResponse[]>('/admin/plans', {
        query: { product_id: p.id, is_active: true },
      }),
    })),
  );
  return entries.filter((entry) => entry.plans.length > 0);
}

function CustomerFacts({ customer }: { customer: CustomerDetail }) {
  return (
    <Panel title="Datos">
      <Facts
        items={[
          ['Razón social', customer.legal_name],
          ['Nombre comercial', customer.trade_name ?? '—'],
          ['Correo', customer.email],
          ['Celular', customer.phone ?? '—'],
          ['Dirección', customer.address ?? '—'],
          ['Alta', dateTime(customer.created_at)],
        ]}
      />
    </Panel>
  );
}

async function load(id: string) {
  return Promise.all([
    central<CustomerDetail>(`/admin/customers/${id}`),
    central<Page<TenancyListItem>>('/admin/tenancies', {
      query: { customer_id: id, page_size: 100 },
    }),
    central<Page<UserResponse>>(`/admin/customers/${id}/users`),
    central<MeResponse>('/auth/me'),
  ]);
}

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [customer, tenancies, users, me] = await load(id);
  const canEdit = Boolean(me.permissions.customers?.edit);
  const taken = new Set(tenancies.items.map((t) => t.product_id));
  const catalog = canEdit ? await availableCatalog(taken) : [];
  return (
    <>
      <PageHeader
        title={customer.display_name}
        description={taxIdText(customer.tax_id_type, customer.tax_id)}
        actions={canEdit ? <CustomerHeaderActions customer={customer} /> : null}
      />
      <CustomerFacts customer={customer} />
      <PortalAdminPanel customerId={customer.id} user={users.items[0]} canEdit={canEdit} />
      <TenanciesPanel customerId={customer.id} tenancies={tenancies.items} catalog={catalog} />
    </>
  );
}
