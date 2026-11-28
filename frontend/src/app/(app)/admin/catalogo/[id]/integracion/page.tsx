import { IntegrationPanel } from '@/features/admin/catalog/IntegrationPanel';
import { central } from '@/lib/central/client';
import type { CredentialsStatus } from '@/lib/central/types';

export default async function ProductIntegrationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const credentials = await central<CredentialsStatus>(`/admin/products/${id}/integration`);
  return <IntegrationPanel productId={id} credentials={credentials} />;
}
