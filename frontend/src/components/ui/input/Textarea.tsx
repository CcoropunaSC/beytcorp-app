import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { fieldControlVariants } from './field.variants';
import { FieldShell, getFieldA11yProps } from './FieldShell';

export interface TextareaProps extends Omit<ComponentProps<'textarea'>, 'id'> {
  readonly id: string;
  readonly label: string;
  readonly error?: string;
  readonly optional?: boolean;
}

/** Área de texto con etiqueta asociada y error accesible. */
export function Textarea({
  id,
  label,
  error,
  optional,
  className,
  rows = 4,
  ...props
}: TextareaProps) {
  return (
    <FieldShell id={id} label={label} error={error} optional={optional}>
      <textarea
        {...getFieldA11yProps(id, error)}
        rows={rows}
        className={cn(
          fieldControlVariants({ invalid: Boolean(error) }),
          'resize-y py-3',
          className,
        )}
        {...props}
      />
    </FieldShell>
  );
}
