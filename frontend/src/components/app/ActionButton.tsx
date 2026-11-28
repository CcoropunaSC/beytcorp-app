'use client';

import type { ReactNode } from 'react';
import { ButtonIcon } from './ButtonIcon';
import { useTransition } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button/Button';
import type { ButtonVariants } from '@/components/ui/button/button.variants';
import type { FormAction } from '@/hooks/useValidatedAction';

/** Acción de un clic (publicar, activar, reintentar): el resultado se avisa en un toast. */
export function ActionButton({
  action,
  values,
  label,
  icon,
  success,
  variant = 'secondary',
  size = 'sm',
}: {
  action: FormAction;
  values: Record<string, string>;
  label: string;
  /** Ícono ya renderizado (p. ej. `<PlusIcon />`): un componente no se puede pasar desde el servidor. */
  icon?: ReactNode;
  success: string;
  variant?: ButtonVariants['variant'];
  size?: ButtonVariants['size'];
}) {
  const [pending, startTransition] = useTransition();
  const run = () =>
    startTransition(async () => {
      const data = new FormData();
      for (const [name, value] of Object.entries(values)) data.append(name, value);
      const result = await action({}, data);
      if (result.error) toast.error(result.error);
      else toast.success(success);
    });
  return (
    <Button type="button" variant={variant} size={size} disabled={pending} onClick={run}>
      <ButtonIcon icon={icon} />
      {pending ? 'Procesando…' : label}
    </Button>
  );
}
