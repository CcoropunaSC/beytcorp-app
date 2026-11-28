'use client';

import { useContactFormStore, type ContactFormStatus as Status } from '@/store/contact-form.store';

export interface ContactFormStatusProps {
  readonly email: string;
}

function getStatusMessage(status: Status, email: string): string {
  switch (status) {
    case 'preparing':
      return 'Preparando tu mensaje…';
    case 'opened':
      return `Abrimos tu cliente de correo con el mensaje listo para enviar. Si no se abrió, escríbenos a ${email}.`;
    case 'error':
      return 'Revisa los campos marcados para continuar.';
    case 'idle':
      return '';
  }
}

/** Región `aria-live` que anuncia el estado del formulario. */
export function ContactFormStatus({ email }: ContactFormStatusProps) {
  const status = useContactFormStore((s) => s.status);
  const message = getStatusMessage(status, email);

  return (
    <p
      role="status"
      aria-live="polite"
      className={status === 'error' ? 'text-sm text-danger' : 'text-sm text-body'}
    >
      {message}
    </p>
  );
}
