'use client';

import ExclamationTriangleIcon from '@heroicons/react/24/outline/ExclamationTriangleIcon';
import { Button } from '@/components/ui/button/Button';
import { CopyButton } from './CopyButton';

export type IssuedCredentials = { name: string; email: string; password: string };

/** Mensaje listo para enviar al usuario con el enlace de ingreso y sus credenciales. */
export function credentialsMessage({ name, email, password }: IssuedCredentials, loginUrl: string) {
  return (
    `Hola ${name}, estas son tus credenciales del portal de clientes:\n` +
    `Ingreso: ${loginUrl}\nCorreo: ${email}\nContraseña temporal: ${password}\n` +
    'Al ingresar te pediremos cambiarla.'
  );
}

function Row({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface-2 px-3 py-2">
      <div className="min-w-0">
        <p className="text-xs text-muted">{label}</p>
        <p className={mono ? 'font-mono tracking-wider text-ink' : 'text-ink'}>{value}</p>
      </div>
      <CopyButton value={value} ariaLabel={`Copiar ${label.toLowerCase()}`} variant="ghost" />
    </div>
  );
}

/**
 * Credenciales recién emitidas (alta o restablecimiento). Solo se muestran una vez: la central
 * guarda el hash, no la contraseña.
 */
export function CredentialsCard({
  credentials,
  onDone,
}: {
  credentials: IssuedCredentials;
  onDone: () => void;
}) {
  const loginUrl = `${window.location.origin}/ingresar`;
  return (
    <div className="flex flex-col gap-4">
      <p className="flex items-start gap-2 rounded-lg border border-accent-amber/40 bg-accent-amber/10 p-3 text-sm text-ink">
        <ExclamationTriangleIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        Copia y entrega estas credenciales ahora: la contraseña no se volverá a mostrar.
      </p>
      <Row label="Correo" value={credentials.email} />
      <Row label="Contraseña temporal" value={credentials.password} mono />
      <div className="flex flex-wrap justify-end gap-2">
        <CopyButton
          value={credentialsMessage(credentials, loginUrl)}
          label="Copiar todo"
          ariaLabel="Copiar mensaje con las credenciales"
        />
        <Button size="sm" onClick={onDone}>
          Listo
        </Button>
      </div>
    </div>
  );
}
