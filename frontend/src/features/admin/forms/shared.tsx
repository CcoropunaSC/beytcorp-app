'use client';

import { SelectField, TextField } from '@/components/app/form-fields';
import { ValidatedForm } from '@/components/app/ValidatedForm';
import { PAYMENT_METHOD_LABELS } from '@/features/app/format';
import type { FormAction } from '@/hooks/useValidatedAction';
import { todayLima } from '@/lib/validation/fields';
import { reasonSchema } from '../schemas/payment';

export type Action = FormAction;

export const METHODS = Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export function HiddenFields({ values }: { values: Record<string, string> }) {
  return Object.entries(values).map(([name, value]) => (
    <input key={name} type="hidden" name={name} value={value} />
  ));
}

/** Pago recibido por un medio externo (el monto lo fija la central). Campos `payment_*`. */
export function PaymentFields() {
  return (
    <fieldset className="grid gap-4 rounded-xl border border-line p-4 sm:grid-cols-2">
      <legend className="px-1 text-sm font-medium text-ink">Pago recibido</legend>
      <SelectField name="payment_method" label="Medio" placeholder="Elige…" options={METHODS} />
      <TextField name="payment_paid_on" type="date" label="Fecha del pago" max={todayLima()} />
      <TextField
        name="payment_reference"
        label="N.º de operación"
        optional
        maxLength={100}
        placeholder="p. ej. 00123456"
      />
      <TextField name="payment_comment" label="Comentario" optional maxLength={500} />
    </fieldset>
  );
}

/** Acción con motivo obligatorio (cerrar, cancelar). */
export function ReasonForm({
  action,
  hidden,
  submit,
  success,
}: {
  action: Action;
  hidden: Record<string, string>;
  submit: string;
  success: string;
}) {
  return (
    <ValidatedForm
      schema={reasonSchema}
      action={action}
      defaultValues={{ reason: '' }}
      hidden={hidden}
      submit={submit}
      success={success}
      variant="secondary"
    >
      <TextField
        name="reason"
        id={`reason-${submit}`}
        label="Motivo"
        maxLength={255}
        placeholder="Explica brevemente el motivo"
      />
    </ValidatedForm>
  );
}
