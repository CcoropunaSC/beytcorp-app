'use client';

import { TextareaField, TextField } from '@/components/app/form-fields';
import { ValidatedForm } from '@/components/app/ValidatedForm';
import { CYCLE_LABELS, money } from '@/features/app/format';
import type { PlanResponse, ProductDetail } from '@/lib/central/types';
import { PricingAssistant } from './PricingAssistant';
import { createPlanAction } from '../catalog-actions';
import { CYCLES, planCreateSchema } from '../schemas/catalog';

function PlanBasics() {
  return (
    <div className="grid gap-4 sm:grid-cols-4">
      <TextField
        id="plan-code"
        name="code"
        label="Código"
        placeholder="pro"
        maxLength={40}
        autoComplete="off"
      />
      <TextField id="plan-name" name="name" label="Nombre" maxLength={100} />
      <TextField
        id="plan-rank"
        name="rank"
        type="number"
        label="Orden (mayor = superior)"
        min={1}
        max={1000}
      />
      <TextField
        id="plan-trial"
        name="trial_days"
        type="number"
        label="Días de prueba"
        min={0}
        max={90}
      />
    </div>
  );
}

function PriceFields() {
  return (
    <fieldset className="rounded-xl border border-line p-4">
      <legend className="px-1 text-sm font-medium text-ink">Precios en soles (al menos uno)</legend>
      <div className="grid gap-4 sm:grid-cols-4">
        {CYCLES.map((cycle) => (
          <TextField
            key={cycle}
            id={`price_${cycle}`}
            name={`price_${cycle}`}
            label={CYCLE_LABELS[cycle]}
            optional
            inputMode="decimal"
            placeholder="0.00"
          />
        ))}
      </div>
    </fieldset>
  );
}

/** Planes actuales del SaaS: orden y precio mensual, para elegir dónde va el nuevo. */
function ExistingPlans({ plans }: { plans: readonly PlanResponse[] }) {
  if (plans.length === 0) return null;
  const sorted = [...plans].sort((a, b) => a.rank - b.rank);
  return (
    <p className="text-xs text-muted">
      Planes actuales:{' '}
      {sorted
        .map((plan) => {
          const monthly = plan.prices.find((p) => p.billing_cycle === 'monthly');
          return `${plan.name} (orden ${plan.rank}${monthly ? `, ${money(monthly.price, plan.currency)}/mes` : ''})`;
        })
        .join(' · ')}
      . El orden define qué plan es superior: debe costar más que el anterior y menos que el
      siguiente.
    </p>
  );
}

function BenefitsField() {
  return (
    <TextareaField
      id="plan-description"
      name="description"
      label="Beneficios (uno por línea; «Etiqueta (ayuda): valor»: ayuda en tooltip y valor resaltado)"
      optional
      rows={4}
      maxLength={500}
      placeholder={
        'Usuarios (incluye al administrador): 3\nCréditos mensuales: 1,000\nFacturación electrónica'
      }
    />
  );
}

/**
 * Plan nuevo: precios por ciclo y beneficios para la web (código, orden y prueba no se editan
 * después). Los límites reales los aplica cada SaaS según el código del plan.
 */
export function CreatePlanForm({
  product,
  plans,
}: {
  product: ProductDetail;
  plans: readonly PlanResponse[];
}) {
  const defaults = {
    code: '',
    name: '',
    rank: '',
    trial_days: '0',
    description: '',
    ...Object.fromEntries(CYCLES.map((c) => [`price_${c}`, ''])),
  };
  return (
    <ValidatedForm
      schema={planCreateSchema(plans)}
      action={createPlanAction}
      defaultValues={defaults}
      hidden={{ product_id: product.id }}
      success="Plan creado."
      submit="Crear plan"
      resetOnSuccess
    >
      <PlanBasics />
      <ExistingPlans plans={plans} />
      <PriceFields />
      <PricingAssistant plans={plans} currency="PEN" />
      <BenefitsField />
      <label className="flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" name="is_featured" /> Destacar como recomendado
      </label>
    </ValidatedForm>
  );
}
