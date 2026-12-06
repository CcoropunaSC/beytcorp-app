'use server';

import { redirect } from 'next/navigation';
import { central, centralPublic } from '@/lib/central/client';
import { CentralError } from '@/lib/central/errors';
import { flash } from '@/lib/central/flash';
import { clearSession, saveSession } from '@/lib/central/session';
import type { TokenResponse } from '@/lib/central/types';
import { homeFor, safeNext } from './routes';
import { loginSchema, passwordSchema } from './schemas';

export type FormState = {
  error?: string;
  fields?: Record<string, string>;
  ok?: boolean;
};

/** Ingreso común al staff y al portal. Guarda la sesión en cookies httpOnly y redirige. */
export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    email: form.get('email'),
    password: form.get('password'),
  });
  if (!parsed.success) {
    return {
      fields: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])),
    };
  }
  let tokens: TokenResponse;
  try {
    tokens = await centralPublic<TokenResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(parsed.data),
      cache: 'no-store',
      forwardClientIp: true,
    });
  } catch (error) {
    if (error instanceof CentralError) return { error: error.detail };
    return { error: 'No pudimos conectar con el servicio. Intenta nuevamente.' };
  }
  await saveSession(tokens);
  if (tokens.user.must_change_password) redirect('/cuenta/contrasena');
  redirect(safeNext(String(form.get('next') ?? ''), tokens.user.role) ?? homeFor(tokens.user.role));
}

export async function logoutAction(): Promise<void> {
  try {
    await central('/auth/logout', { method: 'POST' });
  } catch {
    // La sesión se borra igual en el navegador.
  }
  await clearSession();
  redirect('/ingresar');
}

export async function changePasswordAction(_: FormState, form: FormData): Promise<FormState> {
  const parsed = passwordSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    return {
      fields: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])),
    };
  }
  try {
    await central('/auth/change-password', {
      method: 'POST',
      body: {
        current_password: parsed.data.current_password,
        new_password: parsed.data.new_password,
      },
    });
  } catch (error) {
    if (error instanceof CentralError) return { error: error.detail };
    throw error;
  }
  const me = await central<{ role: string }>('/auth/me');
  await flash('Contraseña actualizada.');
  redirect(homeFor(me.role));
}
