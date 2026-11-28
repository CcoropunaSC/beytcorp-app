import KeyIcon from '@heroicons/react/24/outline/KeyIcon';
import { ModalForm } from '@/components/app/ModalForm';
import { Panel } from '@/components/app/Panel';
import { dateTime } from '@/features/app/format';
import type { CredentialsStatus } from '@/lib/central/types';
import { RotateForm } from '../forms/catalog-forms';

function ApiKeyModal({ productId, exists }: { productId: string; exists: boolean }) {
  return (
    <ModalForm
      label={exists ? 'Generar otra' : 'Generar'}
      icon={<KeyIcon />}
      variant="secondary"
      title={exists ? 'Generar otra API key' : 'Generar API key'}
      description={
        exists
          ? 'La clave actual deja de funcionar: configura la nueva en el SaaS de inmediato.'
          : 'Se muestra una sola vez: cópiala y configúrala en el SaaS.'
      }
    >
      <RotateForm productId={productId} label="Generar API key" />
    </ModalForm>
  );
}

function HowToConnect() {
  return (
    <Panel title="Cómo se conecta el SaaS">
      <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm text-body">
        <li>
          En el SaaS configura <code className="font-mono text-xs">BEYTCORP_CENTRAL_URL</code> y{' '}
          <code className="font-mono text-xs">BEYTCORP_API_KEY</code>.
        </li>
        <li>
          Al contratar una empresa, copia el id de su suscripción (tenant id) y regístrala en la
          consola del SaaS: el SaaS trae de aquí sus datos y su licencia.
        </li>
        <li>
          El SaaS actualiza la licencia cuando un usuario inicia sesión y con «Sincronizar ahora».
          Los límites de cada plan los define el SaaS según el código del plan.
        </li>
      </ol>
    </Panel>
  );
}

/**
 * Integración del SaaS: solo su API key. La central no se conecta al SaaS; el SaaS consulta la
 * licencia de cada empresa al iniciar sesión, con «Sincronizar ahora» o al darla de alta.
 */
export function IntegrationPanel({
  productId,
  credentials,
}: {
  productId: string;
  credentials: CredentialsStatus;
}) {
  const exists = Boolean(credentials.api_key_prefix);
  return (
    <div className="flex flex-col gap-6">
      <Panel title="API key" actions={<ApiKeyModal productId={productId} exists={exists} />}>
        <p className="text-sm text-body">
          {exists ? (
            <>
              <code className="font-mono text-xs text-ink">{credentials.api_key_prefix}…</code>
              {' · generada '}
              {dateTime(credentials.api_key_rotated_at)}
            </>
          ) : (
            'Sin configurar.'
          )}
        </p>
      </Panel>
      <HowToConnect />
    </div>
  );
}
