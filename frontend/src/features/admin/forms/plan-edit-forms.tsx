'use client';

import { CheckboxField, TextareaField, TextField } from '@/components/app/form-fields';
import { ValidatedForm } from '@/components/app/ValidatedForm';
import type { PlanResponse } from '@/lib/central/types';
import { CYCLE_LABELS } from '@/features/app/format';
import {
  deletePlanAction,
  updatePlanAction,
  updatePlanPricesAction,
} from '../catalog-edit-actions';
import { planEditSchema, planPricesSchema } from '../schemas/catalog';
import { ConfirmForm } from './confirm';
import { PricingAssistant } from './PricingAssistant';

/** Datos visibles del plan: nombre, descripción, visibilidad y destacado. Los precios se editan
 * aparte; código y orden no cambian (para eso se crea otro plan). */
export function PlanEditForm({ productId, plan }: { productId: string; plan: PlanResponse }) {
  const id = (field: string) => `p-${field}-${plan.id}`;
  return (
    <ValidatedForm
      schema={planEditSchema}
      action={updatePlanAction}
      defaultValues={{
        name: plan.name,
        description: plan.description ?? '',
        is_public: plan.is_public,
        is_featured: plan.is_featured,
      }}
      hidden={{ product_id: productId, plan_id: plan.id }}
      success="Plan actualizado."
      submit="Guardar plan"
      className="grid gap-4 sm:grid-cols-2"
    >
      <TextField id={id('name')} name="name" label="Nombre" maxLength={100} />
      <div className="sm:col-span-2">
        <TextareaField
          id={id('desc')}
          name="description"
          label="Beneficios (uno por línea; se muestran en la web)"
          optional
          rows={4}
          maxLength={500}
        />
      </div>
      <CheckboxField id={id('public')} name="is_public" label="Mostrar en la web" />
      <CheckboxField id={id('featured')} name="is_featured" label="Recomendado" />
    </ValidatedForm>
  );
}

function PriceInputs({ plan }: { plan: PlanResponse }) {
  return plan.prices.map((p) => (
    <TextField
      key={p.billing_cycle}
      id={`pp-${p.billing_cycle}-${plan.id}`}
      name={`price_${p.billing_cycle}`}
      label={`${CYCLE_LABELS[p.billing_cycle]} (${plan.currency})`}
      inputMode="decimal"
    />
  ));
}

/**
 * Precios del plan por ciclo (política §9): los periodos ya registrados conservan su precio y
 * las renovaciones usan el nuevo. La central exige que un plan superior siga costando más.
 */
export function PlanPricesForm({
  productId,
  plan,
  plans,
}: {
  productId: string;
  plan: PlanResponse;
  plans: readonly PlanResponse[];
}) {
  const cycles = plan.prices.map((p) => p.billing_cycle);
  return (
    <ValidatedForm
      schema={planPricesSchema(cycles, { plans, plan })}
      action={updatePlanPricesAction}
      defaultValues={Object.fromEntries(
        plan.prices.map((p) => [`price_${p.billing_cycle}`, p.price]),
      )}
      hidden={{ product_id: productId, plan_id: plan.id }}
      success="Precios actualizados. Rigen para lo que se registre desde ahora."
      submit="Guardar precios"
      className="grid gap-4 sm:grid-cols-2"
    >
      <PriceInputs plan={plan} />
      <div className="sm:col-span-2">
        <PricingAssistant
          plans={plans}
          currency={plan.currency}
          cycles={cycles}
          rank={plan.rank}
          excludeId={plan.id}
        />
      </div>
    </ValidatedForm>
  );
}

/** Eliminar un plan: solo si nunca se usó en una suscripción. */
export function DeletePlanButton({ productId, plan }: { productId: string; plan: PlanResponse }) {
  return (
    <ConfirmForm
      action={deletePlanAction}
      hidden={{ product_id: productId, plan_id: plan.id }}
      submit="Eliminar"
      success="Plan eliminado."
      confirm={`Se elimina el plan ${plan.name}. Solo es posible si nunca se usó; si no, desactívalo.`}
    />
  );
}
