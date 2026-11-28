'use client';

import TrashIcon from '@heroicons/react/24/outline/TrashIcon';
import { ConfirmAction } from '@/components/app/ConfirmAction';
import type { Action } from './shared';

/** Acción irreversible (eliminar): se confirma en un diálogo y el resultado se avisa en un toast. */
export function ConfirmForm({
  action,
  hidden,
  submit,
  success,
  confirm,
}: {
  action: Action;
  hidden: Record<string, string>;
  submit: string;
  success: string;
  confirm: string;
}) {
  return (
    <ConfirmAction
      action={action}
      values={hidden}
      label={submit}
      icon={<TrashIcon />}
      variant="ghost"
      title={`¿${submit}?`}
      description={confirm}
      confirmLabel={submit === 'Eliminar' ? 'Sí, eliminar' : submit}
      success={success}
      danger
    />
  );
}
