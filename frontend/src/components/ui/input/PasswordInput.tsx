'use client';

import EyeIcon from '@heroicons/react/24/outline/EyeIcon';
import EyeSlashIcon from '@heroicons/react/24/outline/EyeSlashIcon';
import { type ComponentProps, useState } from 'react';
import { cn } from '@/lib/cn';
import { fieldControlVariants } from './field.variants';
import { FieldShell, getFieldA11yProps } from './FieldShell';

export interface PasswordInputProps extends Omit<ComponentProps<'input'>, 'id' | 'type'> {
  readonly id: string;
  readonly label: string;
  readonly error?: string;
  readonly optional?: boolean;
}

/** Campo de contraseña con botón para mostrarla u ocultarla (ícono de ojo). */
export function PasswordInput({
  id,
  label,
  error,
  optional,
  className,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeSlashIcon : EyeIcon;
  return (
    <FieldShell id={id} label={label} error={error} optional={optional}>
      <div className="relative">
        <input
          {...getFieldA11yProps(id, error)}
          type={visible ? 'text' : 'password'}
          className={cn(fieldControlVariants({ invalid: Boolean(error) }), 'h-11 pr-11', className)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={visible}
          aria-controls={id}
          className="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-md text-body focus-ring transition-colors hover:text-ink"
        >
          <Icon aria-hidden="true" className="size-5" />
        </button>
      </div>
    </FieldShell>
  );
}
