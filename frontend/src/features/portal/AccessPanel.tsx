import ArrowTopRightOnSquareIcon from '@heroicons/react/24/outline/ArrowTopRightOnSquareIcon';
import { Facts, Panel } from '@/components/app/Panel';
import { Status } from '@/components/app/Status';
import { Button } from '@/components/ui/button/Button';
import { WhatsAppLink } from '@/features/contact/WhatsAppLink';
import { date } from '@/features/app/format';
import type { TenancyResponse } from '@/lib/central/types';

/** Mensaje prellenado de WhatsApp para renovar la suscripción de un producto. */
export function renewMessage(product: string): string {
  return `Hola, Beytcorp. Quiero renovar mi suscripción de ${product}.`;
}

/** Estado del alta en el SaaS y si hoy se puede ingresar. `renew`: la nota invita a renovar. */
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
      note: 'Tu suscripción no está vigente; tu información se conserva.',
      renew: 'para renovarla.',
    };
  if (tenancy.state === 'grace')
    return {
      tone: 'warn' as const,
      label: 'En período de gracia',
      note: `Tu plan venció el ${date(tenancy.subscription?.ends_on)}. Puedes seguir usando la aplicación hasta el ${date(tenancy.access_until)}.`,
      renew: 'para renovarlo.',
    };
  return { tone: 'ok' as const, label: 'Listo para ingresar', note: null };
}

/** Estado explicado (con la invitación a renovar) y a quién escribir si no puede ingresar. */
function AccessNotes({
  product,
  status,
}: {
  product: string;
  status: ReturnType<typeof accessStatus>;
}) {
  return (
    <>
      {status.note ? (
        <p className="mt-4 text-sm text-body">
          {status.note}
          {'renew' in status ? (
            <>
              {' '}
              <WhatsAppLink message={renewMessage(product)}>
                Escríbenos por WhatsApp
              </WhatsAppLink>{' '}
              {status.renew}
            </>
          ) : null}
        </p>
      ) : null}
      <p className="mt-4 text-xs leading-relaxed text-muted">
        Ingresa a {product} con tu usuario y contraseña de la aplicación. Si aún no tienes acceso o
        no puedes ingresar,{' '}
        <WhatsAppLink message={`Hola, Beytcorp. Necesito ayuda para ingresar a ${product}.`}>
          escríbenos por WhatsApp
        </WhatsAppLink>
        .
      </p>
    </>
  );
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
      <AccessNotes product={tenancy.product_name} status={status} />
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
