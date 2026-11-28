import { z } from 'zod';
import {
  optionalText,
  pastOrToday,
  reason,
  requiredText,
  todayLima,
} from '@/lib/validation/fields';

/** Pago recibido por un medio externo (campos `payment_*`; el monto lo fija la central). */
export const paymentShape = {
  payment_method: z.string().min(1, 'Elige el medio de pago.'),
  payment_paid_on: pastOrToday('la fecha del pago'),
  payment_reference: optionalText(100),
  payment_comment: optionalText(500),
};

export function paymentDefaults() {
  return {
    payment_method: '',
    payment_paid_on: todayLima(),
    payment_reference: '',
    payment_comment: '',
  };
}

export const paymentSchema = z.object(paymentShape);
export const reasonSchema = z.object({ reason });
export const rejectSchema = z.object({ note: requiredText('el motivo del rechazo', 500, 5) });
export const emptySchema = z.object({});
