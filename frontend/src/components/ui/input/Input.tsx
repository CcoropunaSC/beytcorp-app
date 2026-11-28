import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { fieldControlVariants } from './field.variants';
import { FieldShell, getFieldA11yProps } from './FieldShell';

export interface InputProps extends Omit<ComponentProps<'input'>, 'id'> {
  readonly id: string;
  readonly label: string;
  readonly error?: string;
  readonly optional?: boolean;
}

/** Campo de texto con etiqueta asociada y error accesible (`aria-describedby`). */
export function Input({ id, label, error, optional, className, ...props }: InputProps) {
  return (
    <FieldShell id={id} label={label} error={error} optional={optional}>
      <input
        {...getFieldA11yProps(id, error)}
        className={cn(fieldControlVariants({ invalid: Boolean(error) }), 'h-11', className)}
        {...props}
      />
    </FieldShell>
  );
}
