'use client';

import ArrowPathIcon from '@heroicons/react/24/outline/ArrowPathIcon';
import { get, useFormContext, useWatch } from 'react-hook-form';
import { getFieldA11yProps } from '@/components/ui/input/FieldShell';
import { Button } from '@/components/ui/button/Button';
import { fieldControlVariants } from '@/components/ui/input/field.variants';
import { generateTemporaryPassword } from '@/lib/auth/temporary-password';
import { cn } from '@/lib/cn';
import { CopyButton } from './CopyButton';

function usePasswordField(name: string) {
  const { register, setValue, control, formState } = useFormContext();
  const value = String(useWatch({ control, name }) ?? '');
  const error = (get(formState.errors, name) as { message?: string } | undefined)?.message;
  const regenerate = () =>
    setValue(name, generateTemporaryPassword(), { shouldValidate: true, shouldDirty: true });
  return { registration: register(name), value, error, regenerate };
}

function PasswordActions({ value, onRegenerate }: { value: string; onRegenerate: () => void }) {
  return (
    <>
      <CopyButton value={value} ariaLabel="Copiar contraseña temporal" />
      <Button variant="ghost" size="sm" onClick={onRegenerate}>
        <ArrowPathIcon aria-hidden="true" className="size-4" />
        Generar otra
      </Button>
    </>
  );
}

/**
 * Contraseña temporal generada automáticamente (no se escribe): solo lectura, con "Copiar" y
 * "Generar otra". El valor por defecto del formulario debe venir de `generateTemporaryPassword`.
 */
export function GeneratedPasswordField({
  name = 'temporary_password',
  label = 'Contraseña temporal',
}: {
  name?: string;
  label?: string;
}) {
  const { registration, value, error, regenerate } = usePasswordField(name);
  const hintId = `${name}-hint`;
  const a11y = getFieldA11yProps(name, error);
  return (
    <div className="flex flex-col gap-2 sm:col-span-full">
      <label htmlFor={name} className="text-sm font-medium text-ink">
        {label}
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <input
          {...a11y}
          aria-describedby={[a11y['aria-describedby'], hintId].filter(Boolean).join(' ')}
          readOnly
          spellCheck={false}
          autoComplete="off"
          className={cn(
            fieldControlVariants({ invalid: Boolean(error) }),
            'h-11 min-w-0 flex-1 font-mono tracking-wider',
          )}
          {...registration}
        />
        <PasswordActions value={value} onRegenerate={regenerate} />
      </div>
      <p id={hintId} className="text-xs text-muted">
        Generada automáticamente. El usuario deberá cambiarla al ingresar.
        {error ? <span className="block text-danger">{error}</span> : null}
      </p>
    </div>
  );
}
