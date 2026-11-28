import { ActionButton } from '@/components/app/ActionButton';
import type { ProductDetail } from '@/lib/central/types';
import { setProductStatusAction } from '../catalog-actions';

const NEXT = {
  published: ['Publicar en la web', 'SaaS publicado: ya aparece en la web.'],
  retired: ['Retirar del catálogo', 'SaaS retirado: ya no se muestra ni se contrata.'],
} as const;

/** Publica un borrador o retirado; retira uno publicado. */
export function ProductStatusButton({ product }: { product: ProductDetail }) {
  const next = product.status === 'published' ? 'retired' : 'published';
  const [label, success] = NEXT[next];
  return (
    <ActionButton
      action={setProductStatusAction}
      values={{ product_id: product.id, status: next }}
      label={label}
      success={success}
    />
  );
}
