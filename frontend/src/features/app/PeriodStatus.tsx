import { dateTime } from '@/features/app/format';
import type { SubscriptionResponse } from '@/lib/central/types';

/** Estado de un periodo; si se anuló (BC-23), con la fecha y el motivo (solo consola). */
export function PeriodStatus({ period, label }: { period: SubscriptionResponse; label: string }) {
  if (period.status !== 'voided') return <>{label}</>;
  return (
    <span className="text-accent-rose">
      {label}
      <span className="block text-xs text-muted">
        {dateTime(period.ended_at)} · {period.cancel_reason}
      </span>
    </span>
  );
}
