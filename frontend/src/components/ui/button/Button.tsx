import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { buttonVariants, type ButtonVariants } from './button.variants';

type ButtonAsButton = ComponentProps<'button'> & { readonly as?: 'button' };
type ButtonAsLink = ComponentProps<'a'> & { readonly as: 'a'; readonly href: string };

export type ButtonProps = (ButtonAsButton | ButtonAsLink) & ButtonVariants;

/**
 * Botón o enlace con el mismo contrato visual y de foco.
 * Variantes: `primary` (cobalto), `secondary` (contorno), `contrast` (tinta/papel), `inverse`, `success` (WhatsApp), `ghost`, `link`. Tamaños: `sm`, `md`, `lg`, `icon`.
 * Con `as="a"` se renderiza como enlace (anclas, `mailto:`, externos).
 */
export function Button(props: ButtonProps) {
  if (props.as === 'a') {
    const { as: _as, variant, size, className, ...rest } = props;
    return <a className={cn(buttonVariants({ variant, size }), className)} {...rest} />;
  }
  const { as: _as, variant, size, className, type = 'button', ...rest } = props;
  return (
    <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...rest} />
  );
}
