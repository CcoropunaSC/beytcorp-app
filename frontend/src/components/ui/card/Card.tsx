import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { cardVariants, type CardVariants } from './card.variants';

export interface CardProps extends ComponentProps<'div'>, CardVariants {}

/**
 * Tarjeta de esquinas amplias. `default` y `elevated` siguen el tema de la sección (blanca o
 * grafito); `featured` es tinta sólida y `accent` cobalto (CTA).
 * `interactive` añade elevación al hover.
 */
export function Card({ variant, interactive, className, ...props }: CardProps) {
  return <div className={cn(cardVariants({ variant, interactive }), className)} {...props} />;
}
