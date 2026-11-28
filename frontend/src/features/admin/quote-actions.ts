'use server';

import { central } from '@/lib/central/client';
import { CentralError } from '@/lib/central/errors';
import type { ChangePreview } from '@/lib/central/types';
import type { Operation } from './forms/subscription-rules';

const PREVIEW_OPERATION = { renew: 'renew', change: 'upgrade', downgrade: 'downgrade' } as const;

export type QuoteRequest = {
  tenancyId: string;
  operation: Operation;
  planId: string;
  cycle: string;
};

export type QuoteResult = { ok: true; quote: ChangePreview } | { ok: false; error: string };

/**
 * Cotización de una renovación, subida o bajada de plan, sin aplicarla: tipo, fechas, crédito y monto.
 * La calcula la central con la misma lógica que al registrar.
 */
export async function quoteSubscriptionAction(request: QuoteRequest): Promise<QuoteResult> {
  try {
    const quote = await central<ChangePreview>(
      `/admin/tenancies/${request.tenancyId}/subscriptions/preview`,
      {
        query: {
          operation: PREVIEW_OPERATION[request.operation],
          plan_id: request.planId || undefined,
          billing_cycle: request.cycle || undefined,
        },
      },
    );
    return { ok: true, quote };
  } catch (error) {
    if (error instanceof CentralError) return { ok: false, error: error.detail };
    throw error;
  }
}
