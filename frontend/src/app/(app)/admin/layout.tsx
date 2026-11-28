import ArrowPathRoundedSquareIcon from '@heroicons/react/24/outline/ArrowPathRoundedSquareIcon';
import BanknotesIcon from '@heroicons/react/24/outline/BanknotesIcon';
import BuildingOffice2Icon from '@heroicons/react/24/outline/BuildingOffice2Icon';
import CubeIcon from '@heroicons/react/24/outline/CubeIcon';
import ShieldCheckIcon from '@heroicons/react/24/outline/ShieldCheckIcon';
import Squares2X2Icon from '@heroicons/react/24/outline/Squares2X2Icon';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AppShell, type ShellLink } from '@/components/app/AppShell';
import { central } from '@/lib/central/client';
import type { MeResponse } from '@/lib/central/types';

export const metadata: Metadata = { title: 'Consola Beytcorp', robots: { index: false } };

type AdminLink = ShellLink & { module: keyof MeResponse['permissions'] };

const LINKS: readonly AdminLink[] = [
  { href: '/admin', label: 'Inicio', icon: Squares2X2Icon, module: 'dashboard' },
  { href: '/admin/clientes', label: 'Clientes', icon: BuildingOffice2Icon, module: 'customers' },
  {
    href: '/admin/suscripciones',
    label: 'Suscripciones',
    icon: ArrowPathRoundedSquareIcon,
    module: 'subscriptions',
  },
  { href: '/admin/pagos', label: 'Pagos', icon: BanknotesIcon, module: 'payments' },
  { href: '/admin/catalogo', label: 'Catálogo y planes', icon: CubeIcon, module: 'catalog' },
];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const me = await central<MeResponse>('/auth/me');
  const links = LINKS.filter((link) => me.permissions[link.module]?.view);
  return (
    <AppShell
      area="Consola"
      areaIcon={ShieldCheckIcon}
      links={links}
      user={{ name: me.full_name, email: me.email, context: 'Owner', area: 'admin' }}
    >
      {children}
    </AppShell>
  );
}
