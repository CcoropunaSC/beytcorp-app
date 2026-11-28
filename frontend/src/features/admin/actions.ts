'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { FormState } from '@/features/auth/actions';
import { central } from '@/lib/central/client';
import { flash } from '@/lib/central/flash';
import type { CustomerDetail, TenancyResponse } from '@/lib/central/types';
import { fail, payment, text } from './action-utils';

/** Acciones de clientes y suscripciones de la consola. La API valida cada regla. */

// --- Clientes ------------------------------------------------------------------------------

export async function createCustomerAction(_: FormState, form: FormData): Promise<FormState> {
  let customer: CustomerDetail;
  try {
    customer = await central<CustomerDetail>('/admin/customers', {
      method: 'POST',
      idempotencyKey: text(form, 'idempotency_key'),
      body: {
        tax_id_type: text(form, 'tax_id_type'),
        tax_id: text(form, 'tax_id'),
        legal_name: text(form, 'legal_name'),
        trade_name: text(form, 'trade_name'),
        email: text(form, 'email'),
        phone: text(form, 'phone'),
        address: text(form, 'address'),
      },
    });
  } catch (error) {
    return fail(error);
  }
  await flash('Cliente creado.');
  redirect(`/admin/clientes/${customer.id}`);
}

// --- Tenencias y suscripciones -------------------------------------------------------------

export async function createTenancyAction(_: FormState, form: FormData): Promise<FormState> {
  const trial = text(form, 'mode') === 'trial';
  let tenancy: TenancyResponse;
  try {
    tenancy = await central<TenancyResponse>('/admin/tenancies', {
      method: 'POST',
      idempotencyKey: text(form, 'idempotency_key'),
      body: {
        customer_id: text(form, 'customer_id'),
        plan_id: text(form, 'plan_id'),
        billing_cycle: trial ? undefined : text(form, 'billing_cycle'),
        payment: trial ? undefined : payment(form),
      },
    });
  } catch (error) {
    return fail(error);
  }
  await flash(
    'Suscripción creada. El SaaS recibirá el alta en unos segundos y su equipo creará el acceso del cliente.',
  );
  redirect(`/admin/suscripciones/${tenancy.id}`);
}

export async function subscriptionAction(_: FormState, form: FormData): Promise<FormState> {
  const id = text(form, 'tenancy_id');
  const operation = text(form, 'operation');
  const body =
    operation === 'void-last'
      ? { reason: text(form, 'reason') }
      : {
          plan_id: text(form, 'plan_id'),
          billing_cycle: text(form, 'billing_cycle'),
          payment: payment(form),
        };
  const path = `/admin/tenancies/${id}/subscriptions/${operation}`;
  try {
    await central(path, { method: 'POST', body, idempotencyKey: text(form, 'idempotency_key') });
  } catch (error) {
    return fail(error);
  }
  revalidatePath(`/admin/suscripciones/${id}`);
  return { ok: true };
}

// --- Usuario del portal de un cliente (único: su administrador, BC-21) ---------------------
// Sin `revalidatePath`: el modal sigue abierto mostrando las credenciales; la ficha se refresca
// al cerrarlo (si la página cambiara antes, el modal se desmontaría con la contraseña).

/** Crea el administrador de la empresa si aún no lo tiene. La contraseña se generó en el navegador. */
export async function createCustomerUserAction(_: FormState, form: FormData): Promise<FormState> {
  try {
    await central(`/admin/customers/${text(form, 'customer_id')}/users`, {
      method: 'POST',
      idempotencyKey: text(form, 'idempotency_key'),
      body: {
        email: text(form, 'email'),
        full_name: text(form, 'full_name'),
        temporary_password: String(form.get('temporary_password') ?? ''),
      },
    });
  } catch (error) {
    return fail(error);
  }
  return { ok: true };
}

/** Contraseña temporal para el administrador: cierra sus sesiones y la cambia al ingresar. */
export async function resetCustomerUserPasswordAction(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const path = `/admin/customers/${text(form, 'customer_id')}/users/${text(form, 'user_id')}`;
  try {
    await central(`${path}/reset-password`, {
      method: 'POST',
      idempotencyKey: text(form, 'idempotency_key'),
      body: { temporary_password: String(form.get('temporary_password') ?? '') },
    });
  } catch (error) {
    return fail(error);
  }
  return { ok: true };
}
