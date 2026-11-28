import { PlansPanel } from '@/features/admin/catalog/PlansPanel';
import { getProduct } from '@/features/admin/catalog/get-product';
import { central } from '@/lib/central/client';
import type { PlanResponse } from '@/lib/central/types';

export default async function ProductPlansPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, plans] = await Promise.all([
    getProduct(id),
    central<PlanResponse[]>('/admin/plans', { query: { product_id: id } }),
  ]);
  return <PlansPanel product={product} plans={plans} />;
}
