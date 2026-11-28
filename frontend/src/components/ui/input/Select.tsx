import ChevronUpDownIcon from '@heroicons/react/24/outline/ChevronUpDownIcon';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { fieldControlVariants } from './field.variants';
import { FieldShell, getFieldA11yProps } from './FieldShell';

export interface SelectOption {
  readonly value: string;
  readonly label: string;
}

export interface SelectProps extends Omit<ComponentProps<'select'>, 'id' | 'children'> {
  readonly id: string;
  readonly label: string;
  readonly options: readonly SelectOption[];
  readonly placeholder?: string;
  readonly error?: string;
}

/** Selector nativo con estilo de vidrio, etiqueta asociada y error accesible. */
export function Select({
  id,
  label,
  options,
  placeholder,
  error,
  className,
  ...props
}: SelectProps) {
  return (
    <FieldShell id={id} label={label} error={error}>
      <div className="relative">
        <select
          {...getFieldA11yProps(id, error)}
          className={cn(
            fieldControlVariants({ invalid: Boolean(error) }),
            'h-11 appearance-none pr-10',
            className,
          )}
          {...props}
        >
          {placeholder ? <option value="">{placeholder}</option> : null}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronUpDownIcon
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-body"
        />
      </div>
    </FieldShell>
  );
}
