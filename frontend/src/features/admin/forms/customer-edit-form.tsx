'use client';

import { DigitsField, TextareaField, TextField } from '@/components/app/form-fields';
import { ValidatedForm } from '@/components/app/ValidatedForm';
import type { CustomerDetail } from '@/lib/central/types';
import { customerEditSchema } from '../schemas/customer';
import { updateCustomerAction } from '../customer-edit-actions';

/** Datos de contacto y razón social del cliente. El documento no se edita. */
export function EditCustomerForm({ customer }: { customer: CustomerDetail }) {
  return (
    <ValidatedForm
      schema={customerEditSchema}
      action={updateCustomerAction}
      defaultValues={{
        legal_name: customer.legal_name,
        trade_name: customer.trade_name ?? '',
        email: customer.email,
        phone: customer.phone ?? '',
        address: customer.address ?? '',
        notes: customer.notes ?? '',
      }}
      hidden={{ customer_id: customer.id }}
      success="Datos del cliente actualizados."
      submit="Guardar cambios"
      pendingText="Guardando…"
      className="grid gap-4 sm:grid-cols-2"
    >
      <TextField name="legal_name" label="Razón social o nombre completo" maxLength={200} />
      <TextField name="trade_name" label="Nombre comercial" optional maxLength={200} />
      <TextField name="email" type="email" label="Correo de facturación" />
      <DigitsField name="phone" label="Celular" optional maxLength={9} placeholder="987654321" />
      <div className="sm:col-span-2">
        <TextField name="address" label="Dirección" optional maxLength={300} />
      </div>
      <div className="sm:col-span-2">
        <TextareaField name="notes" label="Notas internas" optional maxLength={1000} rows={3} />
      </div>
    </ValidatedForm>
  );
}
