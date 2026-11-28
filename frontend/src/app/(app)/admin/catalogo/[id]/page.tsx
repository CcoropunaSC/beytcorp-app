import PencilSquareIcon from '@heroicons/react/24/outline/PencilSquareIcon';
import { ModalForm } from '@/components/app/ModalForm';
import { Facts, Panel } from '@/components/app/Panel';
import { getProduct } from '@/features/admin/catalog/get-product';
import { DeleteProductForm, EditProductForm } from '@/features/admin/forms/product-edit-forms';
import type { ProductDetail } from '@/lib/central/types';
import { formatTags } from '@/lib/tags';
import { TAX_ID_LABELS } from '@/features/app/format';

const ACCENTS = {
  primary: 'Azul',
  cyan: 'Cian',
  emerald: 'Esmeralda',
  amber: 'Ámbar',
  violet: 'Violeta',
} as const;

function DataActions({ product }: { product: ProductDetail }) {
  return (
    <div className="flex flex-wrap gap-2">
      <ModalForm
        label="Editar datos"
        icon={<PencilSquareIcon />}
        variant="secondary"
        title="Editar datos del SaaS"
        description={`Código ${product.code}: identifica al SaaS en la integración y no cambia.`}
        wide
      >
        <EditProductForm product={product} />
      </ModalForm>
      <DeleteProductForm productId={product.id} />
    </div>
  );
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProduct(id);
  return (
    <div className="flex flex-col gap-6">
      <Panel title="Datos del SaaS" actions={<DataActions product={product} />}>
        <Facts
          items={[
            [
              'Código',
              <code key="c" className="font-mono text-xs">
                {product.code}
              </code>,
            ],
            ['Nombre', product.name],
            ['Frase corta', product.tagline ?? '—'],
            ['Tags', product.tags.length > 0 ? formatTags(product.tags) : '—'],
            ['Descripción', product.description ?? '—'],
            ['Color', ACCENTS[product.accent as keyof typeof ACCENTS] ?? product.accent],
            ['URL de la app', product.app_url ?? '—'],
            [
              'Documento exigido',
              product.required_tax_id_type
                ? TAX_ID_LABELS[product.required_tax_id_type]
                : 'Ninguno',
            ],
            ['Orden en la web', String(product.sort_order)],
            ['Planes en la web', product.show_plans ? 'Se muestran' : 'Ocultos (invita a cotizar)'],
          ]}
        />
      </Panel>
    </div>
  );
}
