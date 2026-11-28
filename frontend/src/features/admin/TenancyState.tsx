import { Status } from '@/components/app/Status';
import { STATE_LABELS } from '@/features/app/format';
import { STATE_TONES } from '@/features/portal/TenancyCard';
import type { SubscriptionState } from '@/lib/central/types';

/** Vigencia de una tenencia, con texto además del color. */
export function TenancyState({ state }: { state: SubscriptionState }) {
  return <Status tone={STATE_TONES[state]}>{STATE_LABELS[state]}</Status>;
}
