'use client';

import CheckIcon from '@heroicons/react/24/outline/CheckIcon';
import ClipboardDocumentIcon from '@heroicons/react/24/outline/ClipboardDocumentIcon';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button/Button';
import type { ButtonVariants } from '@/components/ui/button/button.variants';

/** Copia un texto al portapapeles y confirma en el botón ("Copiado") durante 2 segundos. */
export function CopyButton({
  value,
  label = 'Copiar',
  ariaLabel,
  variant = 'secondary',
}: {
  value: string;
  label?: string;
  ariaLabel?: string;
  variant?: ButtonVariants['variant'];
}) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      toast.error('No se pudo copiar. Selecciona el texto y cópialo manualmente.');
    }
  };

  const Icon = copied ? CheckIcon : ClipboardDocumentIcon;
  return (
    <Button variant={variant} size="sm" onClick={copy} aria-label={ariaLabel}>
      <Icon aria-hidden="true" className="size-4" />
      <span aria-live="polite">{copied ? 'Copiado' : label}</span>
    </Button>
  );
}
