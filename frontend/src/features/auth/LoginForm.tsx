'use client';

import { FormProvider } from 'react-hook-form';
import { PasswordField, TextField } from '@/components/app/form-fields';
import { FormMessage, SubmitButton } from '@/components/app/FormBits';
import { useValidatedAction } from '@/hooks/useValidatedAction';
import { loginAction } from './actions';
import { loginSchema } from './schemas';

export function LoginForm({ next, expired }: { next?: string; expired?: boolean }) {
  const { form, state, pending, formProps } = useValidatedAction({
    schema: loginSchema,
    action: loginAction,
    defaultValues: { email: '', password: '' },
  });
  return (
    <FormProvider {...form}>
      <form {...formProps} className="flex flex-col gap-5">
        {expired && !state.error ? (
          <FormMessage error="Tu sesión expiró. Ingresa nuevamente." />
        ) : null}
        <input type="hidden" name="next" value={next ?? ''} />
        <TextField
          name="email"
          type="email"
          label="Correo electrónico"
          autoComplete="username"
          placeholder="tu@empresa.com"
        />
        <PasswordField name="password" label="Contraseña" autoComplete="current-password" />
        <SubmitButton pending={pending} pendingText="Ingresando…" className="w-full">
          Ingresar
        </SubmitButton>
      </form>
    </FormProvider>
  );
}
