'use client';

import { type ReactNode, useRef, useState } from 'react';
import { ButtonIcon } from './ButtonIcon';
import { Button } from '@/components/ui/button/Button';
import type { ButtonVariants } from '@/components/ui/button/button.variants';
import { DialogFrame } from './DialogFrame';
import { ModalContext } from './modal-context';
import { Tooltip } from './Tooltip';

function useModal() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const show = () => {
    setOpen(true);
    dialog.current?.showModal();
  };
  return { dialog, open, show, hide: () => setOpen(false) };
}

export type ModalFormProps = {
  label: string;
  /** Ícono ya renderizado (p. ej. `<PlusIcon />`): un componente no se puede pasar desde el servidor. */
  icon?: ReactNode;
  title: string;
  description?: string;
  variant?: ButtonVariants['variant'];
  size?: ButtonVariants['size'];
  wide?: boolean;
  /** Si hay motivo, el botón queda deshabilitado y un tooltip lo explica (cursor o teclado). */
  disabledReason?: string;
  children: ReactNode;
};

/**
 * Botón que abre un formulario de creación o edición en un modal. El formulario se monta al
 * abrir (siempre empieza limpio) y el modal se cierra solo cuando se guarda bien.
 */
export function ModalForm({
  label,
  icon,
  title,
  description,
  variant = 'primary',
  size = 'sm',
  wide = false,
  disabledReason,
  children,
}: ModalFormProps) {
  const { dialog, open, show, hide } = useModal();
  const trigger = (
    <Button variant={variant} size={size} onClick={show} disabled={Boolean(disabledReason)}>
      <ButtonIcon icon={icon} />
      {label}
    </Button>
  );
  return (
    <>
      {disabledReason ? <Tooltip content={disabledReason}>{trigger}</Tooltip> : trigger}
      <DialogFrame
        dialogRef={dialog}
        title={title}
        description={description}
        wide={wide}
        onClose={hide}
      >
        <ModalContext.Provider value={() => dialog.current?.close()}>
          {open ? children : null}
        </ModalContext.Provider>
      </DialogFrame>
    </>
  );
}
