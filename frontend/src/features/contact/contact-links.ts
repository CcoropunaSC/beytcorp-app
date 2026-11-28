/** Configuración de los canales de contacto, inyectada por quien llama. */
export interface ContactConfig {
  readonly email: string;
  readonly whatsappNumber: string;
}

/**
 * Construye un enlace `mailto:` simple.
 * @param email Dirección de destino.
 * @param subject Asunto opcional.
 * @returns Enlace `mailto:` con el asunto codificado.
 */
export function buildSimpleMailto(email: string, subject?: string): string {
  const query = subject ? `?subject=${encodeURIComponent(subject)}` : '';
  return `mailto:${email}${query}`;
}

/**
 * Construye el enlace de WhatsApp, con mensaje prellenado si se indica.
 * @param config Configuración de contacto (número en formato internacional).
 * @param message Mensaje inicial opcional.
 * @returns Enlace `https://wa.me/<numero>` o `https://wa.me/<numero>?text=<mensaje>`.
 */
export function buildWhatsAppLink(
  config: Pick<ContactConfig, 'whatsappNumber'>,
  message?: string,
): string {
  const digits = config.whatsappNumber.replace(/\D/g, '');
  const text = message?.trim();
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

/**
 * Formatea un número internacional para mostrarlo (por ejemplo, `+51 999 999 999`).
 * @param number Número solo con dígitos.
 * @returns Número legible con prefijo `+`.
 */
export function formatPhoneNumber(number: string): string {
  const digits = number.replace(/\D/g, '');
  const country = digits.slice(0, digits.length - 9);
  const local = digits.slice(-9).replace(/(\d{3})(?=\d)/g, '$1 ');
  return country ? `+${country} ${local}` : local;
}
