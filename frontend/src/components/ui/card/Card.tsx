import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { cardVariants, type CardVariants } from './card.variants';

export interface CardProps extends ComponentProps<'div'>, CardVariants {}

/**
 * Tarjeta con borde fino. `default` y `elevated` siguen el tema de la sección (blanca o
 * carbón); `featured` es carbón con velo azul y `accent` azul vivo (CTA).
 * `interactive` añade elevación al hover.
 */
export function Card({ variant, interactive, className, ...props }: CardProps) {
  return <div className={cn(cardVariants({ variant, interactive }), className)} {...props} />;
}
