'use client';

import LinkIcon from '@heroicons/react/24/outline/LinkIcon';
import { useState } from 'react';
import { Button } from '@/components/ui/button/Button';

/** Comparte la página del SaaS (menú del sistema en el celular) o copia su enlace. */
export function ShareLinkButton({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ url, title });
        return;
      } catch {
        // Cancelado o no permitido: se copia el enlace.
      }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };
  return (
    <Button variant="secondary" size="sm" onClick={() => void share()}>
      <LinkIcon aria-hidden="true" className="size-4" />
      <span aria-live="polite">{copied ? 'Enlace copiado' : 'Compartir'}</span>
    </Button>
  );
}
