'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { toast, Toaster } from 'sonner';
import { FLASH_COOKIE, readFlash } from '@/lib/flash-cookie';

/** Lee el aviso que dejó una acción antes de redirigir (cookie de un solo uso) y lo muestra. */
function FlashToast() {
  const pathname = usePathname();
  useEffect(() => {
    const message = readFlash(document.cookie);
    if (!message) return;
    document.cookie = `${FLASH_COOKIE}=; Max-Age=0; Path=/; SameSite=Lax`;
    toast.success(message);
  }, [pathname]);
  return null;
}

/** Notificaciones de la zona privada: confirmación o rechazo de cada acción. */
export function AppToaster() {
  return (
    <>
      <Toaster
        theme="dark"
        position="top-right"
        richColors
        closeButton
        duration={5000}
        toastOptions={{ classNames: { toast: 'font-sans' } }}
      />
      <FlashToast />
    </>
  );
}
