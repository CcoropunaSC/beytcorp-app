'use client';

import { FormProvider } from 'react-hook-form';
import { PasswordField } from '@/components/app/form-fields';
import { SubmitButton } from '@/components/app/FormBits';
import { useValidatedAction } from '@/hooks/useValidatedAction';
import { changePasswordAction } from './actions';
import { passwordSchema } from './schemas';

export function ChangePasswordForm() {
  const { form, pending, formProps } = useValidatedAction({
    schema: passwordSchema,
    action: changePasswordAction,
    defaultValues: { current_password: '', new_password: '', confirm: '' },
  });
  return (
    <FormProvider {...form}>
      <form {...formProps} className="flex flex-col gap-5">
        <PasswordField
          name="current_password"
          label="Contraseña actual"
          autoComplete="current-password"
        />
        <PasswordField name="new_password" label="Nueva contraseña" autoComplete="new-password" />
        <p className="-mt-3 text-xs text-muted">
          Mínimo 8 caracteres, con al menos una letra y un número.
        </p>
        <PasswordField
          name="confirm"
          label="Repite la nueva contraseña"
          autoComplete="new-password"
        />
        <SubmitButton pending={pending} pendingText="Guardando…" className="w-full">
          Cambiar contraseña
        </SubmitButton>
      </form>
    </FormProvider>
  );
}
