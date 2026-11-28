'use client';

import type { ReactNode } from 'react';
import { type DefaultValues, type FieldValues, FormProvider } from 'react-hook-form';
import type { z } from 'zod';
import { useIdempotencyKey } from '@/hooks/useIdempotencyKey';
import { type FormAction, useValidatedAction } from '@/hooks/useValidatedAction';
import type { ButtonVariants } from '@/components/ui/button/button.variants';
import { SubmitButton } from './FormBits';

export type ValidatedFormProps<TIn extends FieldValues, TOut extends FieldValues> = {
  schema: z.ZodType<TOut, TIn>;
  action: FormAction;
  defaultValues: DefaultValues<TIn>;
  /** Campos ocultos que lee la acción (ids); se suma la clave de idempotencia. */
  hidden?: Record<string, string>;
  submit: string;
  pendingText?: string;
  success?: string;
  variant?: ButtonVariants['variant'];
  className?: string;
  resetOnSuccess?: boolean;
  /** `false`: el modal sigue abierto al guardar (p. ej. para mostrar credenciales). */
  closeOnSuccess?: boolean;
  onSuccess?: (values: TIn) => void;
  children?: ReactNode;
};

/** Formulario con validación en el navegador (Zod), Server Action, idempotencia y toasts. */
export function ValidatedForm<TIn extends FieldValues, TOut extends FieldValues = TIn>({
  schema,
  action,
  defaultValues,
  hidden = {},
  submit,
  pendingText,
  success,
  variant,
  className = 'flex flex-col gap-4',
  children,
  ...options
}: ValidatedFormProps<TIn, TOut>) {
  const { form, state, pending, formProps } = useValidatedAction({
    schema,
    action,
    defaultValues,
    successMessage: success,
    ...options,
  });
  const key = useIdempotencyKey(state);
  return (
    <FormProvider {...form}>
      <form {...formProps} className={className}>
        {Object.entries({ ...hidden, idempotency_key: key }).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        {children}
        <div className="col-span-full">
          <SubmitButton variant={variant} pending={pending} pendingText={pendingText}>
            {submit}
          </SubmitButton>
        </div>
      </form>
    </FormProvider>
  );
}
