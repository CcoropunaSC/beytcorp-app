import { Empty, PageHeader } from '@/components/app/Panel';
import { TenancyCard } from '@/features/portal/TenancyCard';
import { central } from '@/lib/central/client';
import type { TenancyResponse } from '@/lib/central/types';

export default async function PortalHomePage() {
  const tenancies = await central<TenancyResponse[]>('/portal/tenancies');
  return (
    <>
      <PageHeader
        title="Mis suscripciones"
        description="Tus soluciones de Beytcorp con su plan y vigencia."
      />
      {tenancies.length === 0 ? (
        <Empty>Aún no tienes suscripciones. Escríbenos para contratar una solución.</Empty>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {tenancies.map((tenancy) => (
            <TenancyCard
              key={tenancy.id}
              tenancy={tenancy}
              href={`/portal/suscripciones/${tenancy.id}`}
            />
          ))}
        </div>
      )}
    </>
  );
}
