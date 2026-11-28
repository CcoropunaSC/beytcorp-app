import ExclamationCircleIcon from '@heroicons/react/24/outline/ExclamationCircleIcon';
import type { ReactNode } from 'react';

export interface FieldShellProps {
  readonly id: string;
  readonly label: string;
  readonly error?: string;
  readonly optional?: boolean;
  readonly children: ReactNode;
}

/** Ids derivados para asociar mensajes de error con `aria-describedby`. */
export function getFieldA11yProps(id: string, error?: string) {
  return {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : undefined,
  } as const;
}

/** Etiqueta, control y mensaje de error de un campo de formulario. */
export function FieldShell({ id, label, error, optional, children }: FieldShellProps) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
        {optional ? <span className="ml-1 font-normal text-body">(opcional)</span> : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="flex items-center gap-1.5 text-sm text-danger">
          <ExclamationCircleIcon aria-hidden="true" className="size-4 shrink-0" />
          {error}
        </p>
      ) : null}
    </div>
  );
}
