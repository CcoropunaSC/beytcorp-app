import Link from 'next/link';
import { PageHeader, Panel } from '@/components/app/Panel';
import { money } from '@/features/app/format';
import { central } from '@/lib/central/client';
import type { Dashboard } from '@/lib/central/types';

function Stat({ label, value, href }: { label: string; value: string | number; href?: string }) {
  const body = (
    <>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-semibold tracking-tight text-ink">{value}</p>
    </>
  );
  return href ? (
    <Link
      href={href}
      className="rounded-2xl border border-line bg-surface-1 p-5 focus-ring transition hover:border-primary-400/60"
    >
      {body}
    </Link>
  ) : (
    <div className="rounded-2xl border border-line bg-surface-1 p-5">{body}</div>
  );
}

export default async function AdminHomePage() {
  const data = await central<Dashboard>('/admin/dashboard');
  const totals = (items: Dashboard['mrr']) =>
    items.length ? items.map((item) => money(item.amount, item.currency)).join(' · ') : money(0);
  return (
    <>
      <PageHeader title="Inicio" description="Resumen comercial de los SaaS de Beytcorp." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Clientes activos" value={data.active_customers} href="/admin/clientes" />
        <Stat
          label="Suscripciones vigentes"
          value={data.active_tenancies}
          href="/admin/suscripciones?state=active"
        />
        <Stat label="En prueba" value={data.trials} href="/admin/suscripciones?state=trial" />
        <Stat label="Vencen en 7 días" value={data.expiring_soon} />
        <Stat
          label="En período de gracia"
          value={data.in_grace}
          href="/admin/suscripciones?state=grace"
        />
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Panel title="Ingreso mensual recurrente">
          <p className="text-2xl font-semibold text-ink">{totals(data.mrr)}</p>
        </Panel>
        <Panel title="Cobrado este mes">
          <p className="text-2xl font-semibold text-ink">{totals(data.collected_this_month)}</p>
        </Panel>
      </div>
    </>
  );
}
