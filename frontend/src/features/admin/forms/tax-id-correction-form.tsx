'use client';

import { TextareaField } from '@/components/app/form-fields';
import { TaxIdField } from '@/components/app/TaxIdField';
import { ValidatedForm } from '@/components/app/ValidatedForm';
import type { CustomerDetail } from '@/lib/central/types';
import { correctTaxIdAction } from '../customer-edit-actions';
import { taxIdCorrectionSchema } from '../schemas/customer';

/**
 * Corrige un documento registrado por error. Solo mientras ningún SaaS haya recibido al cliente;
 * el nuevo debe cumplir el documento que exige cada SaaS contratado (lo valida la central).
 */
export function TaxIdCorrectionForm({ customer }: { customer: CustomerDetail }) {
  return (
    <ValidatedForm
      schema={taxIdCorrectionSchema}
      action={correctTaxIdAction}
      defaultValues={{ tax_id_type: customer.tax_id_type, tax_id: customer.tax_id, reason: '' }}
      hidden={{ customer_id: customer.id }}
      success="Documento corregido."
      submit="Corregir documento"
      className="grid gap-4 sm:grid-cols-2"
    >
      <TaxIdField />
      <div className="sm:col-span-2">
        <TextareaField
          name="reason"
          label="Motivo"
          rows={2}
          maxLength={255}
          placeholder="Ej.: se registró con el DNI del gerente en lugar del RUC"
        />
      </div>
    </ValidatedForm>
  );
}
