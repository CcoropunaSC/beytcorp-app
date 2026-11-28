/**
 * Formatos de documentos y teléfonos de Perú. Repiten las reglas de la central
 * (`app/shared/validators.py`) para avisar antes de enviar; la API siempre vuelve a validar.
 */

export const RUC_PREFIXES = ['10', '15', '16', '17', '20'] as const;
const RUC_WEIGHTS = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

/** Dígito verificador del RUC (módulo 11) para sus 10 primeros dígitos. */
export function rucCheckDigit(first10: string): number {
  const total = RUC_WEIGHTS.reduce((sum, weight, i) => sum + weight * Number(first10[i]), 0);
  const check = 11 - (total % 11);
  return check === 10 ? 0 : check === 11 ? 1 : check;
}

/** Motivo por el que un RUC no es válido, o `null` si lo es. */
export function rucIssue(ruc: string): string | null {
  if (!/^\d+$/.test(ruc)) return 'El RUC solo lleva números.';
  if (ruc.length !== 11) return `El RUC tiene 11 dígitos (llevas ${ruc.length}).`;
  if (!RUC_PREFIXES.some((prefix) => ruc.startsWith(prefix)))
    return 'El RUC debe empezar con 10, 15, 16, 17 o 20.';
  if (rucCheckDigit(ruc.slice(0, 10)) !== Number(ruc[10]))
    return 'El RUC no es válido: revisa los dígitos (el último es el verificador).';
  return null;
}

export function dniIssue(dni: string): string | null {
  if (!/^\d+$/.test(dni)) return 'El DNI solo lleva números.';
  if (dni.length !== 8) return `El DNI tiene 8 dígitos (llevas ${dni.length}).`;
  return null;
}

export function foreignIdIssue(value: string): string | null {
  return /^[A-Za-z0-9-]{4,20}$/.test(value)
    ? null
    : 'Usa de 4 a 20 letras, números o guiones (sin espacios).';
}

export function phoneIssue(phone: string): string | null {
  if (!/^\d+$/.test(phone)) return 'El celular solo lleva números.';
  if (!phone.startsWith('9')) return 'El celular empieza con 9.';
  if (phone.length !== 9) return `El celular tiene 9 dígitos (llevas ${phone.length}).`;
  return null;
}

export type TaxIdType = 'ruc' | 'dni' | 'foreign_id';

export function taxIdIssue(type: TaxIdType, value: string): string | null {
  if (type === 'ruc') return rucIssue(value);
  if (type === 'dni') return dniIssue(value);
  return foreignIdIssue(value);
}

/** Longitud máxima y si solo admite dígitos, para el campo del documento. */
export const TAX_ID_INPUT: Record<TaxIdType, { maxLength: number; digits: boolean; hint: string }> =
  {
    ruc: { maxLength: 11, digits: true, hint: '11 dígitos, empieza con 10, 15, 16, 17 o 20' },
    dni: { maxLength: 8, digits: true, hint: '8 dígitos' },
    foreign_id: { maxLength: 20, digits: false, hint: 'Carné de extranjería o pasaporte' },
  };
