import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthCard } from '@/components/app/AuthCard';
import { ChangePasswordForm } from '@/features/auth/ChangePasswordForm';
import { accessToken } from '@/lib/central/session';

export const metadata: Metadata = { title: 'Cambiar contraseña', robots: { index: false } };

export default async function ChangePasswordPage() {
  if (!(await accessToken())) redirect('/ingresar');
  return (
    <AuthCard
      title="Cambia tu contraseña"
      description="Si te asignaron una contraseña temporal, debes cambiarla antes de continuar. Se cerrarán tus otras sesiones."
    >
      <ChangePasswordForm />
    </AuthCard>
  );
}
