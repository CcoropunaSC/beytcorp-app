import { z } from 'zod';
import {
  codeText,
  intText,
  moneyText,
  optionalText,
  optionalUrl,
  requiredText,
} from '@/lib/validation/fields';
import { tagsIssue } from '@/lib/tags';
import { money } from '@/features/app/format';
import { parsePrices, planIssues, type Prices } from '@/features/admin/plans/pricing';
import type { PlanResponse } from '@/lib/central/types';

const productFields = {
  name: requiredText('el nombre', 100),
  tagline: optionalText(200),
  tags: z
    .string()
    .max(300, 'Usa como máximo 300 caracteres.')
    .superRefine((text, ctx) => {
      const issue = tagsIssue(text);
      if (issue) ctx.addIssue({ code: 'custom', message: issue });
    }),
  description: optionalText(2000),
  accent: z.string(),
  app_url: optionalUrl,
  required_tax_id_type: z.string(),
  sort_order: intText('el orden', 0, 999),
  show_plans: z.boolean(),
};

export const productEditSchema = z.object(productFields);
export const productCreateSchema = z.object({
  code: codeText(/^[a-z][a-z0-9-]{1,39}$/, 'mi-saas', 40),
  ...productFields,
});

export const planEditSchema = z.object({
  name: requiredText('el nombre', 100),
  description: optionalText(500),
  is_public: z.boolean(),
  is_featured: z.boolean(),
});

export const CYCLES = ['monthly', 'quarterly', 'semiannual', 'annual'] as const;

type PlanForm = Record<string, string>;

function pricesOf(data: PlanForm): Prices {
  return parsePrices(Object.fromEntries(CYCLES.map((c) => [c, data[`price_${c}`]])));
}

/** Errores del orden comercial (BC-08) y de código u orden repetidos, en su campo. */
function addPlanIssues(
  data: PlanForm,
  ctx: z.RefinementCtx,
  plans: readonly PlanResponse[],
  options: { rank: number | null; currency: string; excludeId?: string },
) {
  const issues = planIssues(
    { rank: options.rank, code: data.code, prices: pricesOf(data) },
    plans,
    (n) => money(n, options.currency),
    options.excludeId,
  );
  for (const [path, message] of Object.entries(issues))
    ctx.addIssue({ code: 'custom', path: [path], message });
}

/**
 * Plan nuevo: al menos un precio y, frente a los planes existentes del SaaS, código y orden
 * libres y precios que respeten el orden comercial. Los límites del plan los define cada SaaS.
 */
export function planCreateSchema(plans: readonly PlanResponse[] = [], currency = 'PEN') {
  const prices = Object.fromEntries(CYCLES.map((c) => [`price_${c}`, moneyText(true)]));
  return z
    .object({
      code: codeText(/^[a-z][a-z0-9_]{1,39}$/, 'pro', 40),
      name: requiredText('el nombre', 100),
      rank: intText('el orden', 1, 1000),
      trial_days: intText('los días de prueba', 0, 90),
      description: optionalText(500),
      ...prices,
    })
    .superRefine((data, ctx) => {
      const values = data as PlanForm;
      if (!CYCLES.some((c) => values[`price_${c}`])) {
        ctx.addIssue({
          code: 'custom',
          path: ['price_monthly'],
          message: 'Define al menos un precio (mensual, trimestral, semestral o anual).',
        });
      }
      const rank = /^\d+$/.test(values.rank ?? '') ? Number(values.rank) : null;
      addPlanIssues(values, ctx, plans, { rank, currency });
    });
}

/** Nuevos precios (política §9): obligatorios para los ciclos que el plan ya vende, y dentro
 * del orden comercial frente a los planes vecinos. */
export function planPricesSchema(
  cycles: readonly string[],
  context?: { plans: readonly PlanResponse[]; plan: PlanResponse },
) {
  return z
    .object(Object.fromEntries(cycles.map((c) => [`price_${c}`, moneyText()])))
    .superRefine((data, ctx) => {
      if (!context) return;
      const { plans, plan } = context;
      addPlanIssues(data as PlanForm, ctx, plans, {
        rank: plan.rank,
        currency: plan.currency,
        excludeId: plan.id,
      });
    });
}
