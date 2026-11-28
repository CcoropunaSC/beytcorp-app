import type { Metadata } from 'next';
import { AuthCard } from '@/components/app/AuthCard';
import { LoginForm } from '@/features/auth/LoginForm';

export const metadata: Metadata = { title: 'Ingresar', robots: { index: false } };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; expirada?: string }>;
}) {
  const params = await searchParams;
  return (
    <AuthCard
      title="Ingresa a tu cuenta"
      description="Portal de clientes para consultar tus suscripciones y el acceso a tus SaaS."
    >
      <LoginForm next={params.next} expired={params.expirada === '1'} />
    </AuthCard>
  );
}
