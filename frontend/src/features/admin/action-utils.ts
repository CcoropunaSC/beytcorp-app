import { revalidatePath } from 'next/cache';
import type { FormState } from '@/features/auth/actions';
import { CentralError } from '@/lib/central/errors';

/** Utilidades de las Server Actions de la consola (sin `'use server'`: no son acciones). */
export function fail(error: unknown): FormState {
  if (error instanceof CentralError) return { error: error.detail, fields: error.fieldErrors() };
  throw error;
}

export function text(form: FormData, name: string): string | undefined {
  const value = String(form.get(name) ?? '').trim();
  return value === '' ? undefined : value;
}

/** Declaración del pago recibido de los campos `payment_*` (el monto lo fija la central). */
export function payment(form: FormData) {
  return {
    method: text(form, 'payment_method'),
    paid_on: text(form, 'payment_paid_on'),
    reference: text(form, 'payment_reference'),
    comment: text(form, 'payment_comment'),
  };
}

/** Tras editar un SaaS: refresca sus páginas de la consola. La landing (`/saas`) lee el catálogo
 * de la central en cada visita, así que ya muestra el cambio. */
export function refreshCatalog(productId: string | undefined): void {
  if (productId) revalidatePath(`/admin/catalogo/${productId}`, 'layout');
  revalidatePath('/admin/catalogo');
}
