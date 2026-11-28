import BuildingOffice2Icon from '@heroicons/react/24/outline/BuildingOffice2Icon';
import Squares2X2Icon from '@heroicons/react/24/outline/Squares2X2Icon';
import UserCircleIcon from '@heroicons/react/24/outline/UserCircleIcon';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/app/AppShell';
import { central } from '@/lib/central/client';
import type { MeResponse } from '@/lib/central/types';

export const metadata: Metadata = { title: 'Portal de clientes', robots: { index: false } };

const LINKS = [
  { href: '/portal', label: 'Mis suscripciones', icon: Squares2X2Icon },
  { href: '/portal/cuenta', label: 'Mi organización', icon: BuildingOffice2Icon },
];

export default async function PortalLayout({ children }: { children: ReactNode }) {
  const me = await central<MeResponse>('/auth/me');
  return (
    <AppShell
      area="Portal"
      areaIcon={UserCircleIcon}
      links={LINKS}
      user={{
        name: me.full_name,
        email: me.email,
        context: me.customer?.display_name,
        area: 'portal',
      }}
    >
      {children}
    </AppShell>
  );
}
