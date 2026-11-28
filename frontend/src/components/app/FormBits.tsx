'use client';

import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button/Button';
import type { ButtonVariants } from '@/components/ui/button/button.variants';

/** Botón de envío de un formulario con Server Action: se deshabilita mientras procesa. */
export function SubmitButton({
  children,
  pendingText = 'Procesando…',
  variant,
  className,
  pending: busy,
}: {
  children: React.ReactNode;
  pendingText?: string;
  /** Estado de envío cuando la acción se llama a mano (formularios validados). */
  pending?: boolean;
  variant?: ButtonVariants['variant'];
  className?: string;
}) {
  const status = useFormStatus();
  const pending = busy ?? status.pending;
  return (
    <Button
      type="submit"
      variant={variant}
      disabled={pending}
      aria-disabled={pending}
      className={className}
    >
      {pending ? pendingText : children}
    </Button>
  );
}

/** Mensaje general del formulario (error de la API o confirmación), anunciado al lector. */
export function FormMessage({ error, success }: { error?: string; success?: string }) {
  if (error) {
    return (
      <p
        role="alert"
        className="rounded-lg border border-accent-rose/40 bg-accent-rose/10 px-3 py-2 text-sm text-accent-rose"
      >
        {error}
      </p>
    );
  }
  if (success) {
    return (
      <p
        role="status"
        className="rounded-lg border border-signal-400/40 bg-signal-500/10 px-3 py-2 text-sm text-signal"
      >
        {success}
      </p>
    );
  }
  return null;
}
