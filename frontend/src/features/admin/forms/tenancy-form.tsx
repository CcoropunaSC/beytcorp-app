'use client';

import { useEffect, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { Select } from '@/components/ui/input/Select';
import { ValidatedForm } from '@/components/app/ValidatedForm';
import { date } from '@/features/app/format';
import type { PlanResponse, ProductDetail } from '@/lib/central/types';
import { todayLima } from '@/lib/validation/fields';
import { createTenancyAction } from '../actions';
import { paymentDefaults } from '../schemas/payment';
import { tenancySchema } from '../schemas/subscription';
import { PlanCycleSelect } from './PlanCycleSelect';
import { PaymentFields } from './shared';

export type CatalogEntry = { product: ProductDetail; plans: PlanResponse[] };

function ModeChoice({ trialDays }: { trialDays: number }) {
  const { register, setValue } = useFormContext();
  useEffect(() => {
    if (!trialDays) setValue('mode', 'paid');
  }, [trialDays, setValue]);
  return (
    <fieldset className="flex gap-3 sm:col-span-2">
      <legend className="mb-2 text-sm font-medium text-ink">Modalidad</legend>
      <label className="flex items-center gap-2 text-sm text-ink">
        <input type="radio" value="paid" {...register('mode')} /> Pagada
      </label>
      <label className="flex items-center gap-2 text-sm text-ink">
        <input type="radio" value="trial" disabled={!trialDays} {...register('mode')} /> Prueba (
        {trialDays} días)
      </label>
    </fieldset>
  );
}

function useCatalogChoice(products: CatalogEntry[]) {
  const [productId, setProductId] = useState(products[0]?.product.id ?? '');
  const [planId, setPlanId] = useState('');
  const plans = products.find((p) => p.product.id === productId)?.plans ?? [];
  const plan = plans.find((p) => p.id === planId) ?? plans[0];
  const chooseProduct = (id: string) => {
    setProductId(id);
    setPlanId('');
  };
  return { productId, chooseProduct, plans, plan, setPlanId };
}

function TenancyFields({ products }: { products: CatalogEntry[] }) {
  const choice = useCatalogChoice(products);
  const paid = useWatch({ name: 'mode' }) === 'paid';
  const options = products.map((p) => ({ value: p.product.id, label: p.product.name }));
  return (
    <>
      <Select
        id="product"
        label="SaaS"
        options={options}
        value={choice.productId}
        onChange={(e) => choice.chooseProduct(e.target.value)}
      />
      <ModeChoice trialDays={choice.plan?.trial_days ?? 0} />
      <PlanCycleSelect
        idPrefix="tenancy"
        plans={choice.plans}
        planId={choice.plan?.id ?? ''}
        onPlanChange={choice.setPlanId}
        showCycle={paid}
      />
      <p className="text-sm text-body sm:col-span-2">
        El periodo empieza hoy, {date(todayLima())}, y la vigencia se calcula desde esa fecha.
      </p>
      {paid ? (
        <div className="sm:col-span-2">
          <PaymentFields />
        </div>
      ) : null}
    </>
  );
}

/** Suscribir un cliente a un SaaS: plan, ciclo o prueba y pago. Los usuarios los gestiona el SaaS. */
export function CreateTenancyForm({
  customerId,
  products,
}: {
  customerId: string;
  products: CatalogEntry[];
}) {
  return (
    <ValidatedForm
      schema={tenancySchema}
      action={createTenancyAction}
      defaultValues={{
        mode: 'paid',
        ...paymentDefaults(),
      }}
      hidden={{ customer_id: customerId }}
      submit="Suscribir y aprovisionar"
      pendingText="Aprovisionando…"
      className="grid gap-4 sm:grid-cols-2"
    >
      <TenancyFields products={products} />
    </ValidatedForm>
  );
}
