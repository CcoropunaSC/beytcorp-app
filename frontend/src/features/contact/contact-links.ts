import { NEED_OPTIONS, type ContactFormData } from './contact.schema';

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

function getNeedLabel(need: ContactFormData['need']): string {
  return NEED_OPTIONS.find((option) => option.value === need)?.label ?? need;
}

/**
 * Arma el asunto y cuerpo del correo a partir de los datos del formulario.
 * @param data Datos validados del formulario.
 * @returns Asunto y cuerpo en texto plano (sin codificar).
 */
export function buildContactMessage(data: ContactFormData): { subject: string; body: string } {
  const needLabel = getNeedLabel(data.need);
  const lines = [
    `Nombre: ${data.name}`,
    `Correo: ${data.email}`,
    data.company ? `Empresa: ${data.company}` : null,
    `Necesidad: ${needLabel}`,
    '',
    data.message,
  ].filter((line): line is string => line !== null);

  return { subject: `Consulta web: ${needLabel} - ${data.name}`, body: lines.join('\n') };
}

/**
 * Construye el enlace `mailto:` prellenado del formulario de contacto.
 * @param config Configuración de contacto (correo de destino).
 * @param data Datos validados del formulario.
 * @returns Enlace con asunto y cuerpo codificados con `encodeURIComponent`.
 */
export function buildMailtoLink(
  config: Pick<ContactConfig, 'email'>,
  data: ContactFormData,
): string {
  const { subject, body } = buildContactMessage(data);
  return `mailto:${config.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * Construye el enlace de WhatsApp con mensaje prellenado.
 * @param config Configuración de contacto (número en formato internacional).
 * @param message Mensaje inicial.
 * @returns Enlace `https://wa.me/<numero>?text=<mensaje>`.
 */
export function buildWhatsAppLink(
  config: Pick<ContactConfig, 'whatsappNumber'>,
  message: string,
): string {
  const digits = config.whatsappNumber.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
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
