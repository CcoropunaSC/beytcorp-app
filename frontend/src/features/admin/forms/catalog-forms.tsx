'use client';

import { useActionState, useEffect } from 'react';
import { toast } from 'sonner';
import { SubmitButton } from '@/components/app/FormBits';
import { ValidatedForm } from '@/components/app/ValidatedForm';
import { createProductAction, rotateCredentialAction, type SecretState } from '../catalog-actions';
import { productCreateSchema } from '../schemas/catalog';
import { productDefaults, ProductSettingsFields, ProductTextFields } from './product-fields';

export function CreateProductForm() {
  return (
    <ValidatedForm
      schema={productCreateSchema}
      action={createProductAction}
      defaultValues={{ code: '', ...productDefaults() }}
      submit="Crear SaaS"
      pendingText="Creando…"
      className="grid gap-4 sm:grid-cols-2"
    >
      <ProductTextFields withCode />
      <ProductSettingsFields />
    </ValidatedForm>
  );
}

/** Genera la API key del SaaS y muestra el valor una sola vez. */
export function RotateForm({ productId, label }: { productId: string; label: string }) {
  const [state, action] = useActionState<SecretState, FormData>(rotateCredentialAction, {});
  useEffect(() => {
    if (state.error) toast.error(state.error);
    if (state.secret) toast.success('Nuevo valor generado. Cópialo y configúralo en el SaaS.');
  }, [state]);
  return (
    <form action={action} className="flex flex-col gap-3">
      {state.secret ? (
        <div
          role="status"
          className="rounded-lg border border-accent-amber/40 bg-accent-amber/10 p-3 text-sm text-ink"
        >
          <p className="mb-1 font-medium">Cópialo ahora: no se volverá a mostrar.</p>
          <code className="block font-mono text-xs break-all">{state.secret}</code>
        </div>
      ) : null}
      <input type="hidden" name="product_id" value={productId} />
      {state.secret ? null : <SubmitButton>{label}</SubmitButton>}
    </form>
  );
}
