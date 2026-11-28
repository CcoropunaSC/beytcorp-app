import type { ReactNode } from 'react';
import { whatsappLink } from '@/lib/contact';
import { cn } from '@/lib/cn';

export interface WhatsAppLinkProps {
  /** Mensaje prellenado. */
  readonly message?: string;
  readonly className?: string;
  readonly children: ReactNode;
}

/** Enlace en línea al WhatsApp oficial (p. ej. «escríbenos» dentro de un texto). */
export function WhatsAppLink({ message, className, children }: WhatsAppLinkProps) {
  return (
    <a
      href={whatsappLink(message)}
      target="_blank"
      rel="noopener noreferrer"
      className={cn('font-medium text-brand hover:underline', className)}
    >
      {children}
    </a>
  );
}
