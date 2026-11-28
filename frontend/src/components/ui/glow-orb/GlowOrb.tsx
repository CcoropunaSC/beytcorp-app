import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

export const glowOrbVariants = cva('pointer-events-none absolute -z-10 rounded-full blur-3xl', {
  variants: {
    color: {
      primary: 'bg-primary-600',
      blue: 'bg-primary-500',
      cyan: 'bg-accent-cyan',
      emerald: 'bg-accent-emerald',
      violet: 'bg-accent-violet',
    },
    size: {
      sm: 'size-56',
      md: 'size-80',
      lg: 'size-[32rem]',
    },
    intensity: {
      soft: 'opacity-25',
      medium: 'opacity-35',
      strong: 'opacity-50',
    },
  },
  defaultVariants: { color: 'primary', size: 'md', intensity: 'medium' },
});

export interface GlowOrbProps
  extends Omit<ComponentProps<'div'>, 'color'>, VariantProps<typeof glowOrbVariants> {}

/**
 * Orbe de luz difusa decorativo. Se posiciona con `className` (top/left...).
 * Variantes: `color` (primary, blue, cyan, emerald, violet), `size` (sm, md, lg), `intensity` (soft, medium, strong).
 */
export function GlowOrb({ color, size, intensity, className, ...props }: GlowOrbProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(glowOrbVariants({ color, size, intensity }), className)}
      {...props}
    />
  );
}
