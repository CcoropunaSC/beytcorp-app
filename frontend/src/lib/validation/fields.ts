import { z } from 'zod';
import { phoneIssue } from './peru';

/**
 * Piezas de esquemas Zod con mensajes en español, claros y accionables. Los valores son texto
 * (lo que da cada input); los opcionales aceptan "" (campo vacío).
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function todayLima(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());
}

export function requiredText(what: string, max: number, min = 1) {
  const base = z.string().trim().min(1, `Ingresa ${what}.`);
  return (min > 1 ? base.min(min, `Escribe al menos ${min} caracteres.`) : base).max(
    max,
    `Usa como máximo ${max} caracteres.`,
  );
}

export function optionalText(max: number) {
  return z.string().trim().max(max, `Usa como máximo ${max} caracteres.`);
}

export function email(what = 'el correo') {
  return z
    .string()
    .trim()
    .min(1, `Ingresa ${what}.`)
    .max(254, 'El correo es demasiado largo.')
    .regex(EMAIL_RE, 'Revisa el correo: debe verse como nombre@empresa.com.');
}

export const optionalEmail = z
  .string()
  .trim()
  .refine(
    (v) => v === '' || EMAIL_RE.test(v),
    'Revisa el correo: debe verse como nombre@empresa.com.',
  );

export const optionalPhone = z
  .string()
  .trim()
  .superRefine((value, ctx) => {
    const issue = value === '' ? null : phoneIssue(value);
    if (issue) ctx.addIssue({ code: 'custom', message: issue });
  });

export const loginPassword = z.string().min(1, 'Ingresa tu contraseña.');

export const newPassword = z
  .string()
  .min(8, 'Usa al menos 8 caracteres.')
  .max(128, 'Usa como máximo 128 caracteres.')
  .regex(/[A-Za-z]/, 'Incluye al menos una letra.')
  .regex(/\d/, 'Incluye al menos un número.');

export const temporaryPassword = z
  .string()
  .min(8, 'La contraseña temporal debe tener al menos 8 caracteres.')
  .max(128, 'Usa como máximo 128 caracteres.');

/** Fecha `AAAA-MM-DD` obligatoria que no puede ser posterior a hoy (hora de Lima). */
export function pastOrToday(what: string) {
  return z
    .string()
    .min(1, `Indica ${what}.`)
    .refine((v) => v <= todayLima(), 'La fecha no puede ser posterior a hoy.');
}

export function requiredDate(what: string) {
  return z.string().min(1, `Indica ${what}.`);
}

/** Entero escrito en un input numérico, dentro de un rango. */
export function intText(what: string, min: number, max: number, optional = false) {
  return z
    .string()
    .trim()
    .superRefine((value, ctx) => {
      if (value === '') {
        if (!optional) ctx.addIssue({ code: 'custom', message: `Indica ${what}.` });
        return;
      }
      if (!/^\d+$/.test(value))
        return ctx.addIssue({ code: 'custom', message: 'Usa solo números enteros.' });
      const n = Number(value);
      if (n < min || n > max)
        ctx.addIssue({ code: 'custom', message: `Debe estar entre ${min} y ${max}.` });
    });
}

/** Monto en soles: positivo, hasta 2 decimales (punto decimal). */
export function moneyText(optional = false) {
  return z
    .string()
    .trim()
    .superRefine((value, ctx) => {
      if (value === '') {
        if (!optional) ctx.addIssue({ code: 'custom', message: 'Ingresa el monto.' });
        return;
      }
      if (!/^\d{1,10}(\.\d{1,2})?$/.test(value))
        return ctx.addIssue({ code: 'custom', message: 'Usa un monto como 149 o 149.90.' });
      if (Number(value) <= 0)
        ctx.addIssue({ code: 'custom', message: 'El monto debe ser mayor que 0.' });
    });
}

export const optionalUrl = z
  .string()
  .trim()
  .max(300, 'Usa como máximo 300 caracteres.')
  .refine(
    (v) =>
      v === '' ||
      /^https?:\/\/[^\s.]+\.[^\s]+/.test(v) ||
      /^https?:\/\/localhost(:\d+)?(\/|$)/.test(v),
    'Escribe una URL completa, por ejemplo https://app.empresa.com.',
  );

export function codeText(pattern: RegExp, example: string, max: number) {
  return z
    .string()
    .trim()
    .min(1, 'Ingresa el código.')
    .max(max, `Usa como máximo ${max} caracteres.`)
    .regex(pattern, `Usa minúsculas sin espacios, empezando con una letra (p. ej. ${example}).`);
}

export const reason = requiredText('el motivo', 255, 5);
