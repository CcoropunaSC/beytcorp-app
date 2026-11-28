import { z } from 'zod';

/** Opciones del campo "tipo de necesidad" (sección 7.8). */
export const NEED_OPTIONS = [
  { value: 'desarrollo', label: 'Desarrollo de software a medida' },
  { value: 'saas', label: 'Solución SaaS' },
  { value: 'datos', label: 'Inteligencia de negocios' },
  { value: 'power-bi', label: 'Tablero Power BI' },
  { value: 'automatizacion', label: 'Automatización de flujos' },
  { value: 'otro', label: 'Otro' },
] as const;

export type NeedType = (typeof NEED_OPTIONS)[number]['value'];

const needValues = NEED_OPTIONS.map((option) => option.value) as [NeedType, ...NeedType[]];

export const contactFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Ingresa tu nombre (mínimo 2 caracteres).')
    .max(80, 'El nombre no debe superar 80 caracteres.'),
  email: z.string().trim().pipe(z.email('Ingresa un correo electrónico válido.')),
  company: z.string().trim().max(100, 'La empresa no debe superar 100 caracteres.'),
  need: z.enum(needValues, 'Selecciona el tipo de necesidad.'),
  message: z
    .string()
    .trim()
    .min(10, 'Cuéntanos un poco más (mínimo 10 caracteres).')
    .max(1000, 'El mensaje no debe superar 1000 caracteres.'),
});

/** Valores tal como los edita el visitante (strings sin validar). */
export interface ContactFormValues {
  name: string;
  email: string;
  company: string;
  need: string;
  message: string;
}

export type ContactFormField = keyof ContactFormValues;

/** Datos ya validados y normalizados. */
export type ContactFormData = z.output<typeof contactFormSchema>;

export type ContactFormErrors = Partial<Record<ContactFormField, string>>;

export const CONTACT_FORM_FIELDS = [
  'name',
  'email',
  'company',
  'need',
  'message',
] as const satisfies readonly ContactFormField[];

export const EMPTY_CONTACT_FORM: ContactFormValues = {
  name: '',
  email: '',
  company: '',
  need: '',
  message: '',
};
