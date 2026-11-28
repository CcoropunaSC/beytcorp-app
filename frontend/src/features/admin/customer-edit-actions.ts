'use server';

import { revalidatePath } from 'next/cache';
import type { FormState } from '@/features/auth/actions';
import { central } from '@/lib/central/client';
import { fail, text } from './action-utils';

/** Edita los datos del cliente. Los SaaS ven el cambio de nombre al consultar su licencia. */
export async function updateCustomerAction(_: FormState, form: FormData): Promise<FormState> {
  const customerId = text(form, 'customer_id');
  const clearable = (name: string) => text(form, name) ?? null;
  try {
    await central(`/admin/customers/${customerId}`, {
      method: 'PATCH',
      body: {
        legal_name: text(form, 'legal_name'),
        trade_name: clearable('trade_name'),
        email: text(form, 'email'),
        phone: clearable('phone'),
        address: clearable('address'),
        notes: clearable('notes'),
      },
    });
  } catch (error) {
    return fail(error);
  }
  revalidatePath(`/admin/clientes/${customerId}`);
  return { ok: true };
}

/** Corrige un documento registrado por error (BC-01), con motivo. */
export async function correctTaxIdAction(_: FormState, form: FormData): Promise<FormState> {
  const customerId = text(form, 'customer_id');
  try {
    await central(`/admin/customers/${customerId}/tax-id`, {
      method: 'PUT',
      body: {
        tax_id_type: text(form, 'tax_id_type'),
        tax_id: text(form, 'tax_id'),
        reason: text(form, 'reason'),
      },
    });
  } catch (error) {
    return fail(error);
  }
  revalidatePath(`/admin/clientes/${customerId}`);
  revalidatePath('/admin/clientes');
  return { ok: true };
}
