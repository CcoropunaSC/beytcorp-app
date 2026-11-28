import PencilSquareIcon from '@heroicons/react/24/outline/PencilSquareIcon';
import { ModalForm } from '@/components/app/ModalForm';
import { Facts, PageHeader, Panel } from '@/components/app/Panel';
import { WhatsAppLink } from '@/features/contact/WhatsAppLink';
import { AccountForm } from '@/features/portal/AccountForm';
import { central } from '@/lib/central/client';
import type { CustomerResponse } from '@/lib/central/types';
import { TAX_ID_LABELS } from '@/features/app/format';

function ContactPanel({ customer, canEdit }: { customer: CustomerResponse; canEdit: boolean }) {
  return (
    <Panel
      title="Contacto"
      actions={
        canEdit ? (
          <ModalForm
            label="Editar contacto"
            icon={<PencilSquareIcon />}
            variant="secondary"
            title="Datos de contacto"
            description="Correo de facturación, celular y dirección de tu empresa."
          >
            <AccountForm customer={customer} />
          </ModalForm>
        ) : null
      }
    >
      <Facts
        items={[
          ['Correo', customer.email],
          ['Celular', customer.phone ?? '—'],
          ['Dirección', customer.address ?? '—'],
        ]}
      />
    </Panel>
  );
}

export default async function AccountPage() {
  const [customer, me] = await Promise.all([
    central<CustomerResponse>('/portal/account'),
    central<{ permissions: Record<string, { edit: boolean }> }>('/auth/me'),
  ]);
  return (
    <>
      <PageHeader title="Mi organización" description="Datos de tu empresa en Beytcorp." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Datos de la empresa">
          <Facts
            items={[
              ['Razón social', customer.legal_name],
              ['Nombre comercial', customer.trade_name ?? '—'],
              [TAX_ID_LABELS[customer.tax_id_type], customer.tax_id],
            ]}
          />
          <p className="mt-4 text-xs text-muted">
            Para cambiar la razón social o el documento,{' '}
            <WhatsAppLink
              message={`Hola, Beytcorp. Quiero actualizar la razón social o el documento de ${customer.legal_name}.`}
            >
              escríbenos por WhatsApp
            </WhatsAppLink>
            .
          </p>
        </Panel>
        <ContactPanel customer={customer} canEdit={Boolean(me.permissions.portal_account?.edit)} />
      </div>
    </>
  );
}
