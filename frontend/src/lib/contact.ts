import { buildWhatsAppLink, type ContactConfig } from '@/features/contact/contact-links';
import { env } from '@/lib/env';

/** Canales oficiales de Beytcorp, tomados de las variables de entorno públicas. */
export const contactConfig: ContactConfig = {
  email: env.NEXT_PUBLIC_CONTACT_EMAIL,
  whatsappNumber: env.NEXT_PUBLIC_WHATSAPP_NUMBER,
};

/**
 * Enlace al WhatsApp oficial de Beytcorp (canal principal de contacto).
 * @param message Mensaje prellenado opcional.
 */
export function whatsappLink(message?: string): string {
  return buildWhatsAppLink(contactConfig, message);
}
