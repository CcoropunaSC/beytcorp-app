import { z } from 'zod';
import { paymentShape } from './payment';

/** Suscripción pagada (exige el pago recibido) o de prueba (sin pago). Empieza hoy (BC-22). */
export const tenancySchema = z
  .object({
    mode: z.enum(['paid', 'trial']),
    payment_method: z.string(),
    payment_paid_on: z.string(),
    payment_reference: z.string(),
    payment_comment: z.string(),
  })
  .superRefine((data, ctx) => {
    if (data.mode !== 'paid') return;
    const payment = z.object(paymentShape).safeParse(data);
    for (const issue of payment.success ? [] : payment.error.issues) {
      ctx.addIssue({ code: 'custom', path: issue.path, message: issue.message });
    }
  });
