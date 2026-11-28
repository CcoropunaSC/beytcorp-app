'use client';

import { cn } from '@/lib/cn';
import {
  bestSaving,
  CYCLE_NAMES,
  type Cycle,
  offeredCycles,
} from '@/features/catalog/plan-compare';
import type { SaasPlanSummary } from '@/types/content';

function CycleOption({
  cycle,
  saving,
  selected,
  onSelect,
}: {
  cycle: Cycle;
  saving: number;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        'rounded-full px-3.5 py-1.5 text-sm focus-ring transition-colors',
        selected ? 'bg-primary-gradient text-on-primary' : 'text-body hover:text-ink',
      )}
    >
      {CYCLE_NAMES[cycle].label}
      {saving > 0 ? (
        <span className={cn('ml-1.5 text-xs', selected ? 'opacity-90' : 'text-brand')}>
          −{saving} %
        </span>
      ) : null}
    </button>
  );
}

/** Selector de ciclo: muestra el mayor ahorro de cada ciclo largo. */
export function CycleToggle({
  plans,
  cycle,
  onChange,
}: {
  plans: readonly SaasPlanSummary[];
  cycle: Cycle;
  onChange: (cycle: Cycle) => void;
}) {
  const cycles = offeredCycles(plans);
  if (cycles.length < 2) return null;
  return (
    <div
      role="radiogroup"
      aria-label="Ciclo de pago"
      className="inline-flex flex-wrap gap-1 rounded-full border border-line bg-surface-2/60 p-1"
    >
      {cycles.map((c) => (
        <CycleOption
          key={c}
          cycle={c}
          saving={bestSaving(plans, c)}
          selected={c === cycle}
          onSelect={() => onChange(c)}
        />
      ))}
    </div>
  );
}
