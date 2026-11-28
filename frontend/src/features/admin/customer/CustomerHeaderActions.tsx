import IdentificationIcon from '@heroicons/react/24/outline/IdentificationIcon';
import PencilSquareIcon from '@heroicons/react/24/outline/PencilSquareIcon';
import { ModalForm } from '@/components/app/ModalForm';
import { taxIdText } from '@/features/app/format';
import type { CustomerDetail } from '@/lib/central/types';
import { EditCustomerForm } from '../forms/customer-edit-form';
import { TaxIdCorrectionForm } from '../forms/tax-id-correction-form';

/**
 * Editar los datos del cliente y, mientras ningún SaaS lo haya recibido, corregir su documento
 * (BC-01). No hay cierre: si se va, no renueva.
 */
export function CustomerHeaderActions({ customer }: { customer: CustomerDetail }) {
  const document = taxIdText(customer.tax_id_type, customer.tax_id);
  return (
    <>
      <ModalForm
        label="Editar datos"
        icon={<PencilSquareIcon />}
        variant="secondary"
        title="Editar cliente"
        description={
          customer.tax_id_editable
            ? `${document}: si está mal, usa «Corregir documento».`
            : `${document}: ya no se puede corregir porque un SaaS ya recibió al cliente.`
        }
        wide
      >
        <EditCustomerForm customer={customer} />
      </ModalForm>
      {customer.tax_id_editable ? (
        <ModalForm
          label="Corregir documento"
          icon={<IdentificationIcon />}
          variant="secondary"
          title="Corregir documento"
          description="Para un documento registrado por error. Solo es posible mientras ningún SaaS haya recibido al cliente; el motivo queda en la bitácora."
          wide
        >
          <TaxIdCorrectionForm customer={customer} />
        </ModalForm>
      ) : null}
    </>
  );
}
