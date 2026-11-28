import Link from 'next/link';
import type { ReactNode } from 'react';
import { ButtonIcon } from './ButtonIcon';
import type { ButtonVariants } from '@/components/ui/button/button.variants';
import { buttonVariants } from '@/components/ui/button/button.variants';
import { cn } from '@/lib/cn';

/** Enlace interno con aspecto de botón (navegación del cliente de Next, sin recargar). */
export function LinkButton({
  href,
  icon,
  variant = 'secondary',
  size = 'sm',
  className,
  children,
}: {
  href: string;
  /** Ícono ya renderizado (p. ej. `<PlusIcon />`): un componente no se puede pasar desde el servidor. */
  icon?: ReactNode;
  variant?: ButtonVariants['variant'];
  size?: ButtonVariants['size'];
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={cn(buttonVariants({ variant, size }), className)}>
      <ButtonIcon icon={icon} />
      {children}
    </Link>
  );
}
