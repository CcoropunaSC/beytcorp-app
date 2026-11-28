'use client';

import { DigitsField, TextField } from '@/components/app/form-fields';
import { TaxIdField } from '@/components/app/TaxIdField';
import { ValidatedForm } from '@/components/app/ValidatedForm';
import { createCustomerAction } from '../actions';
import { customerDefaults, customerSchema } from '../schemas/customer';

function CompanyFields() {
  return (
    <>
      <TaxIdField />
      <TextField name="legal_name" label="Razón social o nombre completo" maxLength={200} />
      <TextField name="trade_name" label="Nombre comercial" optional maxLength={200} />
      <TextField
        name="email"
        type="email"
        label="Correo de facturación"
        autoComplete="email"
        placeholder="facturacion@empresa.com"
      />
      <DigitsField name="phone" label="Celular" optional maxLength={9} placeholder="987654321" />
      <div className="sm:col-span-2">
        <TextField name="address" label="Dirección" optional maxLength={300} />
      </div>
    </>
  );
}

export function CreateCustomerForm() {
  return (
    <ValidatedForm
      schema={customerSchema}
      action={createCustomerAction}
      defaultValues={customerDefaults}
      submit="Crear cliente"
      pendingText="Creando…"
      className="grid gap-4 sm:grid-cols-2"
    >
      <CompanyFields />
    </ValidatedForm>
  );
}
