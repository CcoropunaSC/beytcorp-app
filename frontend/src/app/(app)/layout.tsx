import type { ReactNode } from 'react';
import { AppToaster } from '@/components/app/AppToaster';

/** Zona privada (ingreso, consola y portal): avisos de cada acción en un toast. */
export default function PrivateLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <AppToaster />
    </>
  );
}
