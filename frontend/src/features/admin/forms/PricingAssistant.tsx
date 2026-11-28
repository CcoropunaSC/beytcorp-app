'use client';

import { useEffect } from 'react';
import { priceField as field, PriceCalculator } from './PriceCalculator';
import { useFormContext, useWatch } from 'react-hook-form';
import { CYCLE_LABELS, money } from '@/features/app/format';
import type { BillingCycle, PlanResponse } from '@/lib/central/types';
import {
  CYCLES,
  parsePrices,
  rangeIssue,
  ranges,
  savings,
  type CycleRange,
  type CycleSaving,
} from '../plans/pricing';

type Props = {
  /** Planes del SaaS, para el orden comercial. */
  plans: readonly PlanResponse[];
  currency: string;
  /** Ciclos fijos (edición de precios); sin esto se eligen en la calculadora. */
  cycles?: readonly BillingCycle[];
  /** Orden fijo (edición); sin esto se lee del campo `rank`. */
  rank?: number;
  excludeId?: string;
};

function rangeText(range: CycleRange, format: (n: number) => string): string {
  const { min, max } = range;
  if (min && max) return `Entre ${format(min.price)} y ${format(max.price)}`;
  if (min) return `Mayor que ${format(min.price)} («${min.name}»)`;
  if (max) return `Menor que ${format(max.price)} («${max.name}»)`;
  return 'Sin restricción';
}

function SummaryRow({
  cycle,
  row,
  range,
  format,
}: {
  cycle: BillingCycle;
  row: CycleSaving | undefined;
  range: CycleRange | undefined;
  format: (n: number) => string;
}) {
  const issue = row && range ? rangeIssue(row.price, range, format) : null;
  return (
    <tr className="border-t border-line">
      <td className="px-3 py-2 text-ink">{CYCLE_LABELS[cycle]}</td>
      <td className="px-3 py-2">{row ? format(row.price) : '—'}</td>
      <td className="px-3 py-2">{row ? `${format(row.monthlyEquivalent)} / mes` : '—'}</td>
      <td className="px-3 py-2">
        {row && row.saving > 0 ? `${format(row.saving)} (${row.savingPct} %)` : '—'}
      </td>
      <td
        className={`px-3 py-2 text-xs ${issue ? 'text-accent-rose' : 'text-body'}`}
        data-testid={`range-${cycle}`}
      >
        {range ? (issue ?? rangeText(range, format)) : 'Indica el orden'}
      </td>
    </tr>
  );
}

/** Precios, rango del orden comercial y su revalidación cuando cambia el orden. */
function useLivePrices({ plans, rank, excludeId }: Props) {
  const { control, trigger, getValues } = useFormContext();
  const rankText = useWatch({ control, name: 'rank' }) as string | undefined;
  const values = useWatch({ control, name: CYCLES.map(field) }) as (string | undefined)[];
  const currentRank = rank ?? (/^\d+$/.test(rankText ?? '') ? Number(rankText) : null);
  const prices = parsePrices(Object.fromEntries(CYCLES.map((c, i) => [c, values[i]])));
  // Al cambiar el orden cambian los vecinos: se revalidan los precios ya escritos.
  useEffect(() => {
    const filled = CYCLES.map(field).filter((name) => getValues(name));
    if (filled.length > 0) void trigger([...filled, ...(rank === undefined ? ['rank'] : [])]);
  }, [currentRank, trigger, getValues, rank]);
  return {
    rows: savings(prices),
    byCycle: currentRank === null ? null : ranges(plans, currentRank, excludeId),
  };
}

/**
 * Asistente de precios del plan: calculadora y resumen en vivo con el precio mensual
 * equivalente, el ahorro frente al pago mensual y el rango que exige el orden comercial (BC-08).
 * Va dentro de un `ValidatedForm`; los errores bloquean el guardado desde el esquema.
 */
export function PricingAssistant(props: Props) {
  const { currency, cycles } = props;
  const { rows, byCycle } = useLivePrices(props);
  const format = (n: number) => money(n, currency);
  return (
    <div className="flex flex-col gap-4">
      <PriceCalculator cycles={cycles} currency={currency} />
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full text-sm">
          <caption className="sr-only">Resumen de precios por ciclo</caption>
          <thead className="text-left text-xs text-muted">
            <tr>
              <th className="px-3 py-2 font-medium">Ciclo</th>
              <th className="px-3 py-2 font-medium">Precio</th>
              <th className="px-3 py-2 font-medium">Equivale a</th>
              <th className="px-3 py-2 font-medium">Ahorro</th>
              <th className="px-3 py-2 font-medium">Orden comercial</th>
            </tr>
          </thead>
          <tbody>
            {(cycles ?? CYCLES).map((cycle) => (
              <SummaryRow
                key={cycle}
                cycle={cycle}
                row={rows.find((r) => r.cycle === cycle)}
                range={byCycle?.[cycle]}
                format={format}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
