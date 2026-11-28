/** Formatos de la zona privada (funciones puras). Fechas de negocio en hora de Lima. */
import type {
  BillingCycle,
  CustomerResponse,
  PaymentMethod,
  PaymentListItem,
  SubscriptionResponse,
  SubscriptionState,
} from '@/lib/central/types';

export function money(amount: string | number, currency = 'PEN'): string {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency }).format(Number(amount));
}

/** `2026-11-14` → `14/11/2026` (fecha de calendario, sin zona). */
export function date(value: string | null | undefined): string {
  if (!value) return '—';
  const [y, m, d] = value.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

export function dateTime(value: string | null | undefined): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('es-PE', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Lima',
  }).format(new Date(value));
}

export const CYCLE_LABELS: Record<BillingCycle, string> = {
  monthly: 'Mensual',
  quarterly: 'Trimestral',
  semiannual: 'Semestral',
  annual: 'Anual',
};

export const STATE_LABELS: Record<SubscriptionState, string> = {
  active: 'Vigente',
  trial: 'En prueba',
  grace: 'En gracia',
  none: 'Sin acceso',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Efectivo',
  bank_transfer: 'Transferencia bancaria',
  deposit: 'Depósito',
  card: 'Tarjeta',
  yape: 'Yape',
  plin: 'Plin',
  other: 'Otro',
};

export function cycleOrTrial(
  cycle: BillingCycle | null | undefined,
  isTrial?: boolean | null,
): string {
  return isTrial || !cycle ? 'Prueba' : CYCLE_LABELS[cycle];
}

/**
 * Textos compartidos por la consola y el portal: un mismo dato se nombra igual en los dos.
 */

/** Estado guardado de cada periodo (`commerce.subscriptions.status`). */
export const PERIOD_STATUS_LABELS: Record<SubscriptionResponse['status'], string> = {
  active: 'Vigente',
  scheduled: 'Programado',
  replaced: 'Cambio de plan',
  expired: 'Vencido',
  voided: 'Anulado',
};

export const PAYMENT_SOURCE_LABELS: Record<PaymentListItem['source'], string> = {
  manual: 'Registro manual',
  gateway: 'Pasarela',
};

export const TAX_ID_LABELS: Record<CustomerResponse['tax_id_type'], string> = {
  ruc: 'RUC',
  dni: 'DNI',
  foreign_id: 'Doc. extranjero',
};

/** `RUC 20123456786`. */
export function taxIdText(type: CustomerResponse['tax_id_type'], taxId: string): string {
  return `${TAX_ID_LABELS[type]} ${taxId}`;
}

/** Medio de pago con su n.º de operación: `Yape · Op. 123`. */
export function paymentMethodText(method: PaymentMethod, reference: string | null): string {
  return `${PAYMENT_METHOD_LABELS[method]}${reference ? ` · Op. ${reference}` : ''}`;
}

/** Monto de un periodo: lo cobrado, o «Prueba sin costo». */
export function periodAmount(period: SubscriptionResponse): string {
  return period.is_trial ? 'Prueba sin costo' : money(period.amount_due, period.currency);
}

/** Pago de un periodo: fecha, medio y n.º de operación (`—` si no tiene). */
export function periodPayment(period: SubscriptionResponse): string {
  if (period.is_trial) return 'Sin costo';
  const payment = period.payment;
  if (!payment) return '—';
  return `${date(payment.paid_on)} · ${paymentMethodText(payment.method, payment.reference)}`;
}
