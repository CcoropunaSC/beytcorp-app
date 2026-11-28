'use client';

import type { ComponentProps } from 'react';
import { get, type RegisterOptions, useFormContext } from 'react-hook-form';
import { Input } from '@/components/ui/input/Input';
import { PasswordInput } from '@/components/ui/input/PasswordInput';
import { Select, type SelectOption } from '@/components/ui/input/Select';
import { Textarea } from '@/components/ui/input/Textarea';
import { onlyDigits } from '@/lib/validation/peru';

/**
 * Campos conectados al formulario de React Hook Form del `FormProvider` más cercano: se
 * registran solos, muestran su error y el `name` del input es el del esquema (lo lee la acción).
 */

function useField(name: string, options?: RegisterOptions) {
  const { register, formState } = useFormContext();
  const error = (get(formState.errors, name) as { message?: string } | undefined)?.message;
  return { registration: register(name, options), error };
}

type BaseProps = { name: string; label: string; id?: string };
type InputProps = BaseProps & Omit<ComponentProps<typeof Input>, 'id' | 'name' | 'label'>;

export function TextField({ name, label, id, ...props }: InputProps) {
  const { registration, error } = useField(name);
  return <Input id={id ?? name} label={label} error={error} {...props} {...registration} />;
}

/** Solo admite dígitos (quita lo demás al escribir o pegar): RUC, DNI, celular. */
export function DigitsField({ name, label, id, ...props }: InputProps) {
  const { registration, error } = useField(name);
  return (
    <Input
      id={id ?? name}
      label={label}
      error={error}
      inputMode="numeric"
      autoComplete="off"
      {...props}
      {...registration}
      onChange={(event) => {
        event.target.value = onlyDigits(event.target.value);
        return registration.onChange(event);
      }}
    />
  );
}

export function PasswordField({
  name,
  label,
  id,
  ...props
}: BaseProps & Omit<ComponentProps<typeof PasswordInput>, 'id' | 'name' | 'label'>) {
  const { registration, error } = useField(name);
  return <PasswordInput id={id ?? name} label={label} error={error} {...props} {...registration} />;
}

export function TextareaField({
  name,
  label,
  id,
  ...props
}: BaseProps & Omit<ComponentProps<typeof Textarea>, 'id' | 'name' | 'label'>) {
  const { registration, error } = useField(name);
  return <Textarea id={id ?? name} label={label} error={error} {...props} {...registration} />;
}

export function SelectField({
  name,
  label,
  id,
  options,
  ...props
}: BaseProps & { options: readonly SelectOption[] } & Omit<
    ComponentProps<typeof Select>,
    'id' | 'name' | 'label' | 'options'
  >) {
  const { registration, error } = useField(name);
  return (
    <Select
      id={id ?? name}
      label={label}
      options={options}
      error={error}
      {...props}
      {...registration}
    />
  );
}

export function CheckboxField({ name, label, id }: BaseProps) {
  const { registration, error } = useField(name);
  const inputId = id ?? name;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={inputId} className="flex items-start gap-2 text-sm text-ink">
        <input
          id={inputId}
          type="checkbox"
          className="mt-0.5"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
          {...registration}
        />
        {label}
      </label>
      {error ? (
        <p id={`${inputId}-error`} className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
