'use client';

import type { ReactNode } from 'react';
import { ButtonIcon } from './ButtonIcon';
import ExclamationTriangleIcon from '@heroicons/react/24/outline/ExclamationTriangleIcon';
import { useRef, useTransition } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button/Button';
import type { ButtonVariants } from '@/components/ui/button/button.variants';
import type { FormAction } from '@/hooks/useValidatedAction';
import { cn } from '@/lib/cn';
import { DialogFrame } from './DialogFrame';

export type ConfirmActionProps = {
  action: FormAction;
  /** Datos que recibe la acción (ids, nuevo estado…). */
  values: Record<string, string>;
  /** Texto del botón que abre la confirmación. */
  label: string;
  /** Ícono ya renderizado (p. ej. `<PlusIcon />`): un componente no se puede pasar desde el servidor. */
  icon?: ReactNode;
  title: string;
  description: string;
  confirmLabel: string;
  success: string;
  danger?: boolean;
  variant?: ButtonVariants['variant'];
  size?: ButtonVariants['size'];
};

const DANGER =
  'border-accent-rose/60 bg-accent-rose/15 text-accent-rose hover:border-accent-rose hover:bg-accent-rose/25';

function useConfirm({ action, values, success }: ConfirmActionProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();
  const run = () =>
    startTransition(async () => {
      const data = new FormData();
      for (const [name, value] of Object.entries({
        ...values,
        idempotency_key: crypto.randomUUID(),
      }))
        data.append(name, value);
      const result = await action({}, data);
      dialog.current?.close();
      if (result.error) toast.error(result.error);
      else toast.success(success);
    });
  return { dialog, pending, run };
}

function WarningIcon({ danger }: { danger: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid size-10 shrink-0 place-items-center rounded-full',
        danger ? 'bg-accent-rose/15 text-accent-rose' : 'bg-primary-500/15 text-brand',
      )}
    >
      <ExclamationTriangleIcon className="size-5" />
    </span>
  );
}

/**
 * Acción que se confirma en un diálogo (Escape, la X o "Cancelar" la descartan). El resultado,
 * bien o rechazado con el motivo de la central, se avisa en un toast.
 */
export function ConfirmAction(props: ConfirmActionProps) {
  const { label, icon, title, description, confirmLabel, danger = false } = props;
  const { dialog, pending, run } = useConfirm(props);
  return (
    <>
      <Button
        type="button"
        size={props.size ?? 'sm'}
        variant={props.variant ?? 'secondary'}
        onClick={() => dialog.current?.showModal()}
      >
        <ButtonIcon icon={icon} />
        {label}
      </Button>
      <DialogFrame
        dialogRef={dialog}
        title={title}
        onClose={() => undefined}
        icon={<WarningIcon danger={danger} />}
      >
        <p className="text-sm leading-relaxed text-body">{description}</p>
        <div className="mt-6 flex justify-end gap-3">
          <Button type="button" variant="ghost" size="sm" onClick={() => dialog.current?.close()}>
            Cancelar
          </Button>
          <Button
            type="button"
            size="sm"
            variant={danger ? 'secondary' : 'primary'}
            disabled={pending}
            className={danger ? DANGER : undefined}
            onClick={run}
          >
            {pending ? 'Procesando…' : confirmLabel}
          </Button>
        </div>
      </DialogFrame>
    </>
  );
}
