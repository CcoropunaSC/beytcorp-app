'use client';

import XMarkIcon from '@heroicons/react/24/outline/XMarkIcon';
import { type ReactNode, type RefObject, useId } from 'react';
import { cn } from '@/lib/cn';

function DialogHeader({
  titleId,
  title,
  description,
  icon,
  dialogRef,
}: {
  titleId: string;
  title: string;
  description?: string;
  icon?: ReactNode;
  dialogRef: RefObject<HTMLDialogElement | null>;
}) {
  return (
    <header className="sticky top-0 z-10 flex items-start gap-4 border-b border-line bg-surface-1 px-6 py-4">
      {icon}
      <div className="min-w-0 flex-1">
        <h2 id={titleId} className="text-lg font-semibold text-ink">
          {title}
        </h2>
        {description ? <p className="mt-1 text-sm text-body">{description}</p> : null}
      </div>
      <button
        type="button"
        onClick={() => dialogRef.current?.close()}
        aria-label="Cerrar"
        className="grid size-8 shrink-0 place-items-center rounded-lg text-muted focus-ring hover:bg-surface-3 hover:text-ink"
      >
        <XMarkIcon aria-hidden="true" className="size-5" />
      </button>
    </header>
  );
}

/**
 * Marco común de los diálogos de la consola y el portal (`<dialog>` nativo: atrapa el foco,
 * Escape lo cierra y el fondo queda inerte). Título, descripción, botón de cerrar y contenido.
 */
export function DialogFrame({
  dialogRef,
  title,
  description,
  onClose,
  wide = false,
  icon,
  children,
}: {
  dialogRef: RefObject<HTMLDialogElement | null>;
  title: string;
  description?: string;
  onClose: () => void;
  wide?: boolean;
  icon?: ReactNode;
  children: ReactNode;
}) {
  const titleId = useId();
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      className={cn(
        'm-auto max-h-[calc(100dvh-2rem)] overflow-x-hidden overflow-y-auto rounded-2xl border border-line bg-surface-1 p-0 text-left text-pretty [overflow-wrap:anywhere] text-ink shadow-elevated backdrop:bg-carbon-950/70 backdrop:backdrop-blur-sm',
        wide ? 'w-[min(52rem,calc(100vw-2rem))]' : 'w-[min(30rem,calc(100vw-2rem))]',
      )}
    >
      <DialogHeader
        titleId={titleId}
        title={title}
        description={description}
        icon={icon}
        dialogRef={dialogRef}
      />
      <div className="px-6 py-5">{children}</div>
    </dialog>
  );
}
