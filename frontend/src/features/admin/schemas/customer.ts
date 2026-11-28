import { z } from 'zod';
import {
  email,
  optionalPhone,
  optionalText,
  requiredText,
  temporaryPassword,
} from '@/lib/validation/fields';
import { taxIdIssue, type TaxIdType } from '@/lib/validation/peru';

/** Alta de cliente: documento según su tipo (RUC con dígito verificador, DNI de 8 dígitos). */
export const customerSchema = z
  .object({
    tax_id_type: z.enum(['ruc', 'dni', 'foreign_id']),
    tax_id: z.string().trim().min(1, 'Ingresa el número de documento.'),
    legal_name: requiredText('la razón social o nombre', 200),
    trade_name: optionalText(200),
    email: email('el correo de facturación'),
    phone: optionalPhone,
    address: optionalText(300),
  })
  .superRefine((data, ctx) => {
    const issue = data.tax_id ? taxIdIssue(data.tax_id_type as TaxIdType, data.tax_id) : null;
    if (issue) ctx.addIssue({ code: 'custom', path: ['tax_id'], message: issue });
  });

export const customerDefaults = {
  tax_id_type: 'ruc' as const,
  tax_id: '',
  legal_name: '',
  trade_name: '',
  email: '',
  phone: '',
  address: '',
};

/** Único usuario del portal (su administrador) con contraseña temporal generada. */
export const userSchema = z.object({
  full_name: requiredText('el nombre completo', 150),
  email: email(),
  temporary_password: temporaryPassword,
});

/** Restablecimiento: solo la contraseña temporal generada. */
export const passwordResetSchema = z.object({ temporary_password: temporaryPassword });

/** Edición del cliente: el documento no cambia (lo identifica). */
export const customerEditSchema = z.object({
  legal_name: requiredText('la razón social o nombre', 200),
  trade_name: optionalText(200),
  email: email('el correo de facturación'),
  phone: optionalPhone,
  address: optionalText(300),
  notes: optionalText(1000),
});

/** Corrección del documento (BC-01): tipo, número y motivo (queda en la bitácora). */
export const taxIdCorrectionSchema = z
  .object({
    tax_id_type: z.enum(['ruc', 'dni', 'foreign_id']),
    tax_id: z.string().trim().min(1, 'Ingresa el número de documento.'),
    reason: z
      .string()
      .trim()
      .min(5, 'Explica el motivo (al menos 5 caracteres).')
      .max(255, 'Usa como máximo 255 caracteres.'),
  })
  .superRefine((data, ctx) => {
    const issue = data.tax_id ? taxIdIssue(data.tax_id_type as TaxIdType, data.tax_id) : null;
    if (issue) ctx.addIssue({ code: 'custom', path: ['tax_id'], message: issue });
  });
