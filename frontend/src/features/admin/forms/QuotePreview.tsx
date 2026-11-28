'use client';

import { useEffect, useState } from 'react';
import { date, money } from '@/features/app/format';
import type { ChangePreview } from '@/lib/central/types';
import { quoteSubscriptionAction, type QuoteRequest, type QuoteResult } from '../quote-actions';

const KIND: Record<ChangePreview['change_type'], string> = {
  new: 'Nuevo periodo',
  renewal: 'Renovación',
  upgrade: 'Subida de plan',
  downgrade: 'Bajada de plan',
};

/** Cotización del pedido actual; mientras llega la del plan o ciclo nuevo, `null` (Calculando…). */
function useQuote(request: QuoteRequest): QuoteResult | null {
  const { tenancyId, operation, planId, cycle } = request;
  const key = [tenancyId, operation, planId, cycle].join('|');
  const [state, setState] = useState<{ key: string; result: QuoteResult } | null>(null);
  useEffect(() => {
    let current = true;
    void quoteSubscriptionAction({ tenancyId, operation, planId, cycle }).then((result) => {
      if (current) setState({ key: [tenancyId, operation, planId, cycle].join('|'), result });
    });
    return () => {
      current = false;
    };
  }, [tenancyId, operation, planId, cycle]);
  return state?.key === key ? state.result : null;
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className={strong ? 'font-semibold text-ink' : 'text-ink'}>{value}</dd>
    </div>
  );
}

function startsLater(quote: ChangePreview, today: string): boolean {
  return quote.starts_on > today;
}

function QuoteDetails({ quote: q, today }: { quote: ChangePreview; today: string }) {
  const credit = Number(q.credit_applied) > 0;
  return (
    <section aria-live="polite" className="rounded-lg border border-line bg-surface-2 p-3 text-sm">
      <p className="mb-2 font-semibold text-ink">{KIND[q.change_type]}</p>
      <dl className="flex flex-col gap-1">
        <Row label="Periodo" value={`${date(q.starts_on)} al ${date(q.ends_on)}`} />
        <Row
          label={credit ? 'Valor del nuevo plan por los días restantes' : 'Precio'}
          value={money(q.price, q.currency)}
        />
        {credit ? (
          <Row
            label="Valor no consumido del plan actual"
            value={`− ${money(q.credit_applied, q.currency)}`}
          />
        ) : null}
        <Row label="A pagar" value={money(q.amount_due, q.currency)} strong />
      </dl>
      {startsLater(q, today) ? (
        <p className="mt-2 text-xs text-muted">
          El pago se registra hoy; el periodo empieza el {date(q.starts_on)}, al terminar el actual.
        </p>
      ) : null}
    </section>
  );
}

/** Cotización de la central antes de registrar: tipo, periodo, precio, crédito y monto a pagar. */
export function QuotePreview({ request, today }: { request: QuoteRequest; today: string }) {
  const result = useQuote(request);
  if (!result) {
    return (
      <p className="rounded-lg border border-line p-3 text-sm text-muted" aria-live="polite">
        Calculando…
      </p>
    );
  }
  if (!result.ok) {
    return (
      <p
        role="alert"
        className="rounded-lg border border-accent-rose/40 bg-accent-rose/10 p-3 text-sm text-ink"
      >
        {result.error}
      </p>
    );
  }
  return <QuoteDetails quote={result.quote} today={today} />;
}
