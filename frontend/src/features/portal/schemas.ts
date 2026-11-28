import { z } from 'zod';
import { email, optionalPhone, optionalText, pastOrToday } from '@/lib/validation/fields';

export const accountSchema = z.object({
  email: email('el correo de facturación'),
  phone: optionalPhone,
  address: optionalText(300),
});

export const paymentReportSchema = z.object({
  method: z.string().min(1, 'Elige el medio de pago.'),
  paid_on: pastOrToday('la fecha del pago'),
  reference: optionalText(100),
  comment: optionalText(500),
});
