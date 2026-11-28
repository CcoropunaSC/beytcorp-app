'use server';

import { revalidatePath } from 'next/cache';
import type { FormState } from '@/features/auth/actions';
import { central } from '@/lib/central/client';
import { CentralError } from '@/lib/central/errors';

/**
 * Acciones del portal. Cada formulario trae su `idempotency_key` (generada al dibujarlo): un
 * doble envío no repite la operación. Los errores de negocio vienen de la API.
 */
function fail(error: unknown): FormState {
  if (error instanceof CentralError) return { error: error.detail, fields: error.fieldErrors() };
  throw error;
}

function text(form: FormData, name: string): string | undefined {
  const value = String(form.get(name) ?? '').trim();
  return value === '' ? undefined : value;
}

export async function updateAccountAction(_: FormState, form: FormData): Promise<FormState> {
  try {
    await central('/portal/account', {
      method: 'PATCH',
      body: {
        email: text(form, 'email'),
        phone: text(form, 'phone') ?? null,
        address: text(form, 'address') ?? null,
      },
    });
  } catch (error) {
    return fail(error);
  }
  revalidatePath('/portal/cuenta');
  return { ok: true };
}
