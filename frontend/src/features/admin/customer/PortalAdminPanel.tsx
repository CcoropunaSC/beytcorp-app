import KeyIcon from '@heroicons/react/24/outline/KeyIcon';
import UserPlusIcon from '@heroicons/react/24/outline/UserPlusIcon';
import { ModalForm } from '@/components/app/ModalForm';
import { Facts, Panel } from '@/components/app/Panel';
import { Status } from '@/components/app/Status';
import { dateTime } from '@/features/app/format';
import type { UserResponse } from '@/lib/central/types';
import { CreatePortalAdminForm, ResetPortalAdminPasswordForm } from './PortalAdminForms';

function AdminState({ user }: { user: UserResponse }) {
  if (!user.is_active) return <Status tone="off">Bloqueado</Status>;
  if (user.must_change_password) return <Status tone="warn">Contraseña temporal</Status>;
  return <Status tone="ok">Activo</Status>;
}

function CreateAdminButton({ customerId }: { customerId: string }) {
  return (
    <ModalForm
      label="Crear administrador"
      icon={<UserPlusIcon />}
      title="Administrador del portal"
      description="Es el único usuario de la empresa en el portal. Recibirá una contraseña temporal."
      wide
    >
      <CreatePortalAdminForm customerId={customerId} />
    </ModalForm>
  );
}

function ResetPasswordButton({ customerId, user }: { customerId: string; user: UserResponse }) {
  return (
    <ModalForm
      label="Restablecer contraseña"
      icon={<KeyIcon />}
      variant="secondary"
      title="Restablecer contraseña"
      description="Genera una contraseña temporal para entregarla al administrador."
      wide
    >
      <ResetPortalAdminPasswordForm customerId={customerId} user={user} />
    </ModalForm>
  );
}

/**
 * Único usuario del portal de la empresa: su administrador (BC-21). El owner lo crea si falta y
 * le restablece la contraseña; no se edita, no se da de baja ni se elimina.
 */
export function PortalAdminPanel({
  customerId,
  user,
  canEdit,
}: {
  customerId: string;
  user: UserResponse | undefined;
  canEdit: boolean;
}) {
  if (!user) {
    return (
      <Panel
        title="Administrador del portal"
        className="mt-6"
        actions={canEdit ? <CreateAdminButton customerId={customerId} /> : null}
      >
        <p className="text-sm text-body">La empresa aún no tiene usuario en el portal.</p>
      </Panel>
    );
  }
  const canReset = canEdit && user.is_active;
  return (
    <Panel
      title="Administrador del portal"
      className="mt-6"
      actions={canReset ? <ResetPasswordButton customerId={customerId} user={user} /> : null}
    >
      <Facts
        items={[
          ['Nombre', user.full_name],
          ['Correo', user.email],
          ['Estado', <AdminState key="estado" user={user} />],
          ['Último ingreso', dateTime(user.last_login_at)],
        ]}
      />
    </Panel>
  );
}
