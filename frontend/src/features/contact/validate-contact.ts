import {
  CONTACT_FORM_FIELDS,
  contactFormSchema,
  type ContactFormData,
  type ContactFormErrors,
  type ContactFormField,
  type ContactFormValues,
} from './contact.schema';

export type ContactValidationResult =
  | { readonly success: true; readonly data: ContactFormData }
  | { readonly success: false; readonly errors: ContactFormErrors };

function isContactField(value: unknown): value is ContactFormField {
  return CONTACT_FORM_FIELDS.some((field) => field === value);
}

/**
 * Valida los valores del formulario con el esquema Zod.
 * @param values Valores actuales del formulario.
 * @returns Datos normalizados o el primer mensaje de error por campo.
 */
export function validateContactForm(values: ContactFormValues): ContactValidationResult {
  const result = contactFormSchema.safeParse(values);
  if (result.success) return { success: true, data: result.data };

  const errors: ContactFormErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (isContactField(field) && !errors[field]) errors[field] = issue.message;
  }
  return { success: false, errors };
}

/**
 * Devuelve el primer campo con error según el orden visual del formulario.
 * @param errors Errores por campo.
 * @returns Nombre del campo o `undefined` si no hay errores.
 */
export function getFirstErrorField(errors: ContactFormErrors): ContactFormField | undefined {
  return CONTACT_FORM_FIELDS.find((field) => Boolean(errors[field]));
}
