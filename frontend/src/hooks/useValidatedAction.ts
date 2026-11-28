'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type FormEvent, startTransition, useActionState, useEffect, useRef } from 'react';
import {
  type DefaultValues,
  type FieldValues,
  type Path,
  useForm,
  type UseFormReturn,
} from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';
import { useModalClose } from '@/components/app/modal-context';
import type { FormState } from '@/features/auth/actions';

export type FormAction = (state: FormState, form: FormData) => Promise<FormState>;

/** Errores por campo de la central en su input, toast del resultado y limpieza al terminar. */
function useServerFeedback<TIn extends FieldValues, TOut extends FieldValues>(
  state: FormState,
  form: UseFormReturn<TIn, unknown, TOut>,
  options: {
    defaultValues: DefaultValues<TIn>;
    resetOnSuccess: boolean;
    successMessage?: string;
    closeOnSuccess: boolean;
    onSuccess?: (values: TIn) => void;
  },
) {
  const closeModal = useModalClose();
  useEffect(() => {
    for (const [name, message] of Object.entries(state.fields ?? {})) {
      form.setError(name.replaceAll('.', '_') as Path<TIn>, { type: 'server', message });
    }
    if (state.error) toast.error(state.error);
    if (state.ok && options.successMessage) toast.success(options.successMessage);
    if (state.ok) options.onSuccess?.(form.getValues());
    if (state.ok && options.resetOnSuccess) form.reset(options.defaultValues);
    if (state.ok && options.closeOnSuccess) closeModal?.();
    // Solo reacciona a cada respuesta nueva de la acción.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
}

/**
 * Une React Hook Form + Zod con una Server Action:
 * - Valida en el navegador al salir de cada campo y al enviar (mensajes al lado del campo).
 * - Si todo es válido, envía el `FormData` del formulario a la acción (sin JavaScript, el
 *   formulario se envía igual y valida la central).
 * - Avisa en un toast si la acción terminó bien o fue rechazada (mensaje de la central).
 * - Los errores de la central por campo (`payment.method`) se muestran en su input
 *   (`payment_method`).
 */
export type SuccessOptions<TIn extends FieldValues> = {
  resetOnSuccess?: boolean;
  /** Toast al terminar bien; los errores generales siempre se muestran en un toast. */
  successMessage?: string;
  /** `false`: el modal sigue abierto al guardar (p. ej. para mostrar credenciales). */
  closeOnSuccess?: boolean;
  /** Valores enviados, al terminar bien (antes de limpiar el formulario). */
  onSuccess?: (values: TIn) => void;
};

export function useValidatedAction<TIn extends FieldValues, TOut extends FieldValues = TIn>({
  schema,
  action,
  defaultValues,
  resetOnSuccess = false,
  closeOnSuccess = true,
  ...success
}: {
  schema: z.ZodType<TOut, TIn>;
  action: FormAction;
  defaultValues: DefaultValues<TIn>;
} & SuccessOptions<TIn>) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {});
  const form = useForm<TIn, unknown, TOut>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues,
  });
  const ref = useRef<HTMLFormElement>(null);

  useServerFeedback(state, form, { defaultValues, resetOnSuccess, closeOnSuccess, ...success });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const element = event.currentTarget;
    void form.handleSubmit(() => {
      const data = new FormData(element);
      startTransition(() => formAction(data));
    })(event);
  };

  return {
    form,
    state,
    pending,
    formProps: { ref, action: formAction, onSubmit, noValidate: true },
  };
}
