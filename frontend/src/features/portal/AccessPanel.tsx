import ArrowTopRightOnSquareIcon from '@heroicons/react/24/outline/ArrowTopRightOnSquareIcon';
import { Facts, Panel } from '@/components/app/Panel';
import { Status } from '@/components/app/Status';
import { Button } from '@/components/ui/button/Button';
import { date } from '@/features/app/format';
import type { TenancyResponse } from '@/lib/central/types';

/** Estado del alta en el SaaS y si hoy se puede ingresar. */
function accessStatus(tenancy: TenancyResponse) {
  if (!tenancy.provisioned_at)
    return {
      tone: 'info' as const,
      label: 'Preparando tu acceso…',
      note: 'Estamos creando tu cuenta en la aplicación. Te avisaremos cuando puedas ingresar.',
    };
  if (tenancy.state === 'none')
    return {
      tone: 'warn' as const,
      label: 'Sin acceso',
      note: 'Tu suscripción no está vigente. Escríbenos para renovarla; tu información se conserva.',
    };
  if (tenancy.state === 'grace')
    return {
      tone: 'warn' as const,
      label: 'En período de gracia',
      note: `Tu plan venció el ${date(tenancy.subscription?.ends_on)}. Puedes seguir usando la aplicación hasta el ${date(tenancy.access_until)}; escríbenos para renovarlo.`,
    };
  return { tone: 'ok' as const, label: 'Listo para ingresar', note: null };
}

/**
 * Cómo entrar al SaaS: si el alta ya está lista y el enlace a la aplicación. Los usuarios del
 * SaaS los gestiona el propio SaaS, no la central; al cliente no se le explica ese detalle.
 */
export function AccessPanel({ tenancy }: { tenancy: TenancyResponse }) {
  const status = accessStatus(tenancy);
  const canEnter = Boolean(tenancy.provisioned_at) && tenancy.state !== 'none';
  const appUrl = canEnter ? tenancy.app_url : null;
  return (
    <Panel title="Acceso a la aplicación">
      <Facts
        items={[
          [
            'Estado',
            <Status key="s" tone={status.tone}>
              {status.label}
            </Status>,
          ],
        ]}
      />
      {status.note ? <p className="mt-4 text-sm text-body">{status.note}</p> : null}
      <p className="mt-4 text-xs leading-relaxed text-muted">
        Ingresa a {tenancy.product_name} con tu usuario y contraseña de la aplicación. Si aún no
        tienes acceso o no puedes ingresar, escríbenos.
      </p>
      {appUrl ? (
        <Button
          as="a"
          href={appUrl}
          target="_blank"
          rel="noopener noreferrer"
          size="sm"
          className="mt-4"
        >
          <ArrowTopRightOnSquareIcon aria-hidden="true" className="size-4" />
          Ir a la aplicación
        </Button>
      ) : null}
    </Panel>
  );
}
