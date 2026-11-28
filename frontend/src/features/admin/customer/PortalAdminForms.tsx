'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { CredentialsCard, type IssuedCredentials } from '@/components/app/CredentialsCard';
import { TextField } from '@/components/app/form-fields';
import { GeneratedPasswordField } from '@/components/app/GeneratedPasswordField';
import { useModalClose } from '@/components/app/modal-context';
import { ValidatedForm } from '@/components/app/ValidatedForm';
import { generateTemporaryPassword } from '@/lib/auth/temporary-password';
import { createCustomerUserAction, resetCustomerUserPasswordAction } from '../actions';
import { passwordResetSchema, userSchema } from '../schemas/customer';

/**
 * Muestra las credenciales cuando la central confirma. Al cerrar el modal (Listo, Escape o la X)
 * se refresca la ficha: las acciones no revalidan para no desmontar el modal con la contraseña.
 */
function useIssuedCredentials() {
  const router = useRouter();
  const closeModal = useModalClose();
  const [issued, setIssued] = useState<IssuedCredentials | null>(null);
  const issuedRef = useRef(false);
  useEffect(
    () => () => {
      if (issuedRef.current) router.refresh();
    },
    [router],
  );
  const show = (credentials: IssuedCredentials) => {
    issuedRef.current = true;
    setIssued(credentials);
  };
  const done = () => (closeModal ? closeModal() : router.refresh());
  return { issued, show, done };
}

/** Alta del único usuario de la empresa (su administrador) con contraseña generada. */
export function CreatePortalAdminForm({ customerId }: { customerId: string }) {
  const { issued, show, done } = useIssuedCredentials();
  const [password] = useState(generateTemporaryPassword);
  if (issued) return <CredentialsCard credentials={issued} onDone={done} />;
  return (
    <ValidatedForm
      schema={userSchema}
      action={createCustomerUserAction}
      defaultValues={{ full_name: '', email: '', temporary_password: password }}
      hidden={{ customer_id: customerId }}
      success="Administrador creado."
      submit="Crear administrador"
      pendingText="Creando…"
      className="grid gap-4 sm:grid-cols-2"
      closeOnSuccess={false}
      onSuccess={(values) =>
        show({ name: values.full_name, email: values.email, password: values.temporary_password })
      }
    >
      <TextField name="full_name" label="Nombre completo" maxLength={150} autoComplete="off" />
      <TextField name="email" type="email" label="Correo" autoComplete="off" />
      <GeneratedPasswordField />
    </ValidatedForm>
  );
}

/** Nueva contraseña temporal para el administrador: cierra sus sesiones. */
export function ResetPortalAdminPasswordForm({
  customerId,
  user,
}: {
  customerId: string;
  user: { id: string; full_name: string; email: string };
}) {
  const { issued, show, done } = useIssuedCredentials();
  const [password] = useState(generateTemporaryPassword);
  if (issued) return <CredentialsCard credentials={issued} onDone={done} />;
  return (
    <ValidatedForm
      schema={passwordResetSchema}
      action={resetCustomerUserPasswordAction}
      defaultValues={{ temporary_password: password }}
      hidden={{ customer_id: customerId, user_id: user.id }}
      success="Contraseña restablecida."
      submit="Restablecer contraseña"
      pendingText="Restableciendo…"
      closeOnSuccess={false}
      onSuccess={(values) =>
        show({ name: user.full_name, email: user.email, password: values.temporary_password })
      }
    >
      <p className="text-sm text-body">
        Se cierran las sesiones de <strong className="text-ink">{user.full_name}</strong> (
        {user.email}) y deberá cambiar la contraseña al ingresar.
      </p>
      <GeneratedPasswordField label="Nueva contraseña temporal" />
    </ValidatedForm>
  );
}
