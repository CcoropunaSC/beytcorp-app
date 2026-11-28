import CurrencyDollarIcon from '@heroicons/react/24/outline/CurrencyDollarIcon';
import CheckCircleIcon from '@heroicons/react/24/outline/CheckCircleIcon';
import NoSymbolIcon from '@heroicons/react/24/outline/NoSymbolIcon';
import PencilSquareIcon from '@heroicons/react/24/outline/PencilSquareIcon';
import PlusIcon from '@heroicons/react/24/outline/PlusIcon';
import { ActionButton } from '@/components/app/ActionButton';
import { type Column, DataTable } from '@/components/app/DataTable';
import { ModalForm } from '@/components/app/ModalForm';
import { Panel } from '@/components/app/Panel';
import { actionsColumn } from '@/components/app/RowActions';
import { Status } from '@/components/app/Status';
import { CYCLE_LABELS, money } from '@/features/app/format';
import type { PlanResponse, ProductDetail } from '@/lib/central/types';
import { togglePlanAction } from '../catalog-actions';
import { DeletePlanButton, PlanEditForm, PlanPricesForm } from '../forms/plan-edit-forms';
import { CreatePlanForm } from '../forms/plan-form';

/** Beneficios del plan (una línea por beneficio en la descripción), como en la web. */
function benefitsText(plan: PlanResponse): string {
  const lines = (plan.description ?? '').split('\n').map((line) => line.trim());
  return lines.filter(Boolean).join(' · ') || '—';
}

function PlanName({ plan }: { plan: PlanResponse }) {
  return (
    <span className="text-ink">
      {plan.name}
      <span className="block text-xs text-muted">
        <code className="font-mono">{plan.code}</code> · orden {plan.rank}
        {plan.trial_days ? ` · ${plan.trial_days} días de prueba` : ''}
      </span>
    </span>
  );
}

function PlanStatus({ plan }: { plan: PlanResponse }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      <Status tone={plan.is_active ? 'ok' : 'off'}>{plan.is_active ? 'Activo' : 'Inactivo'}</Status>
      {plan.is_featured ? <Status tone="info">Recomendado</Status> : null}
      {plan.is_public ? null : <Status tone="off">Oculto</Status>}
    </span>
  );
}

type PlanProps = { plan: PlanResponse; productId: string; plans: readonly PlanResponse[] };

function PricesModal({ plan, productId, plans }: PlanProps) {
  return (
    <ModalForm
      label="Precios"
      icon={<CurrencyDollarIcon />}
      variant="secondary"
      title={`Precios del plan ${plan.name}`}
      description="Rigen para los periodos que se registren desde ahora; los ya registrados conservan su precio."
      wide
    >
      <PlanPricesForm productId={productId} plan={plan} plans={plans} />
    </ModalForm>
  );
}

function PlanActions({ plan, productId, plans }: PlanProps) {
  return (
    <>
      <ModalForm
        label="Editar"
        icon={<PencilSquareIcon />}
        variant="secondary"
        title={`Editar plan ${plan.name}`}
        description="Código, orden y prueba no cambian: para eso crea otro plan y desactiva este."
        wide
      >
        <PlanEditForm productId={productId} plan={plan} />
      </ModalForm>
      <PricesModal plan={plan} productId={productId} plans={plans} />
      <ActionButton
        action={togglePlanAction}
        values={{ plan_id: plan.id, product_id: productId, is_active: String(!plan.is_active) }}
        label={plan.is_active ? 'Desactivar' : 'Activar'}
        icon={plan.is_active ? <NoSymbolIcon /> : <CheckCircleIcon />}
        variant="ghost"
        success={plan.is_active ? 'Plan desactivado: ya no se vende.' : 'Plan activado.'}
      />
      <DeletePlanButton productId={productId} plan={plan} />
    </>
  );
}

function columns(productId: string, plans: readonly PlanResponse[]): Column<PlanResponse>[] {
  return [
    { header: 'Plan', cell: (p) => <PlanName plan={p} /> },
    {
      header: 'Precios',
      cell: (p) =>
        p.prices
          .map((x) => `${CYCLE_LABELS[x.billing_cycle]} ${money(x.price, p.currency)}`)
          .join(' · '),
    },
    {
      header: 'Incluye',
      cell: benefitsText,
      className: 'max-w-xs px-4 py-3 text-xs text-body',
    },
    { header: 'Tenencias', cell: (p) => p.tenancy_count, align: 'right' },
    { header: 'Estado', cell: (p) => <PlanStatus plan={p} /> },
    actionsColumn((p) => <PlanActions plan={p} productId={productId} plans={plans} />),
  ];
}

/** Planes del SaaS: tabla con acciones y alta de uno nuevo en un modal. */
export function PlansPanel({ product, plans }: { product: ProductDetail; plans: PlanResponse[] }) {
  const action = (
    <ModalForm
      label="Nuevo plan"
      icon={<PlusIcon />}
      title="Nuevo plan"
      description="Código, orden y prueba no se editan después. Un plan de mayor orden debe costar más. Los límites del plan los define el SaaS según su código."
      wide
    >
      <CreatePlanForm product={product} plans={plans} />
    </ModalForm>
  );
  return (
    <Panel title="Planes" actions={action}>
      <DataTable
        rows={plans}
        rowKey={(p) => p.id}
        empty="Sin planes."
        caption="Planes"
        columns={columns(product.id, plans)}
      />
    </Panel>
  );
}
