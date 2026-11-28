import Link from 'next/link';
import { DataTable } from '@/components/app/DataTable';
import { PageHeader } from '@/components/app/Panel';
import { date, money, PAYMENT_SOURCE_LABELS, paymentMethodText } from '@/features/app/format';
import { central } from '@/lib/central/client';
import type { Page, PaymentListItem } from '@/lib/central/types';

/** Monto; el de un periodo anulado (BC-23) va tachado y no cuenta como cobrado. */
function AmountCell({ payment: p }: { payment: PaymentListItem }) {
  if (!p.voided) return <>{money(p.amount, p.currency)}</>;
  return (
    <span className="text-muted">
      <s>{money(p.amount, p.currency)}</s>
      <span className="block text-xs text-accent-rose" title={p.void_reason ?? ''}>
        Anulado · no cuenta como cobrado
      </span>
    </span>
  );
}

export default async function AdminPaymentsPage() {
  const payments = await central<Page<PaymentListItem>>('/admin/payments', {
    query: { page_size: 100 },
  });
  return (
    <>
      <PageHeader
        title="Pagos"
        description="Pagos confirmados de todas las suscripciones. Los de un periodo anulado se muestran tachados y no cuentan como cobrados."
      />
      <DataTable
        rows={payments.items}
        rowKey={(p) => p.id}
        empty="Sin pagos."
        caption="Pagos"
        columns={[
          { header: 'Fecha', cell: (p) => date(p.paid_on) },
          {
            header: 'Cliente',
            cell: (p) => (
              <Link
                href={`/admin/clientes/${p.customer_id}`}
                className="text-brand hover:underline"
              >
                {p.customer_name}
              </Link>
            ),
          },
          { header: 'SaaS y plan', cell: (p) => `${p.product_name} · ${p.plan_name}` },
          { header: 'Medio', cell: (p) => paymentMethodText(p.method, p.reference) },
          { header: 'Origen', cell: (p) => PAYMENT_SOURCE_LABELS[p.source] },
          { header: 'Monto', align: 'right', cell: (p) => <AmountCell payment={p} /> },
        ]}
      />
    </>
  );
}
