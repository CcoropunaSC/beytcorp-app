import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

export type ContainerProps = ComponentProps<'div'>;

/** Contenedor de ancho máximo `max-w-7xl` con el padding horizontal del sistema. */
export function Container({ className, ...props }: ContainerProps) {
  return <div className={cn('mx-auto w-full max-w-7xl px-6 lg:px-8', className)} {...props} />;
}
