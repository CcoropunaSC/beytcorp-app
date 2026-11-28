'use client';

import { DigitsField, TextField } from '@/components/app/form-fields';
import { ValidatedForm } from '@/components/app/ValidatedForm';
import type { CustomerResponse } from '@/lib/central/types';
import { updateAccountAction } from './actions';
import { accountSchema } from './schemas';

export function AccountForm({ customer }: { customer: CustomerResponse }) {
  return (
    <ValidatedForm
      schema={accountSchema}
      action={updateAccountAction}
      defaultValues={{
        email: customer.email,
        phone: customer.phone ?? '',
        address: customer.address ?? '',
      }}
      success="Datos de contacto actualizados."
      submit="Guardar"
      pendingText="Guardando…"
    >
      <TextField name="email" type="email" label="Correo de facturación" autoComplete="email" />
      <DigitsField name="phone" label="Celular" optional maxLength={9} placeholder="987654321" />
      <TextField name="address" label="Dirección" optional maxLength={300} />
    </ValidatedForm>
  );
}
