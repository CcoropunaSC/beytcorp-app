import Link from 'next/link';
import { Status, type StatusTone } from '@/components/app/Status';
import { cycleOrTrial, date, STATE_LABELS } from '@/features/app/format';
import type { SubscriptionState, TenancyResponse } from '@/lib/central/types';

export const STATE_TONES: Record<SubscriptionState, StatusTone> = {
  active: 'ok',
  trial: 'info',
  grace: 'warn',
  none: 'danger',
};

function Actions({ tenancy, href }: { tenancy: TenancyResponse; href: string }) {
  return (
    <div className="mt-auto flex flex-wrap gap-2 pt-2">
      <Link
        href={href}
        className="rounded-full bg-primary-gradient px-4 py-2 text-sm font-medium text-on-primary focus-ring"
      >
        Ver detalle
      </Link>
      {tenancy.app_url ? (
        <a
          href={tenancy.app_url}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg border border-line-strong px-3.5 py-2 text-sm text-ink focus-ring"
        >
          Ir a la aplicación
        </a>
      ) : null}
    </div>
  );
}

/** Resumen de un SaaS del cliente: plan y vigencia (el consumo se ve en cada SaaS). */
export function TenancyCard({ tenancy, href }: { tenancy: TenancyResponse; href: string }) {
  const sub = tenancy.subscription;
  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-1 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-ink">{tenancy.product_name}</h2>
          <p className="text-sm text-body">
            {sub
              ? `${sub.plan_name} · ${cycleOrTrial(sub.billing_cycle, sub.is_trial)}`
              : 'Sin plan vigente'}
          </p>
        </div>
        <Status tone={STATE_TONES[tenancy.state]}>{STATE_LABELS[tenancy.state]}</Status>
      </div>
      <p className="text-sm text-body">
        Acceso hasta: <strong className="text-ink">{date(tenancy.access_until)}</strong>
        {tenancy.scheduled ? (
          <span className="block text-xs text-brand">
            Desde el {date(tenancy.scheduled.starts_on)}: {tenancy.scheduled.plan_name}
          </span>
        ) : null}
      </p>
      <Actions tenancy={tenancy} href={href} />
    </article>
  );
}
