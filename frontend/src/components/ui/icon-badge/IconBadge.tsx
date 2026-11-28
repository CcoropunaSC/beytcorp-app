import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import type { HeroIconComponent } from '@/types/hero-icon';

export const iconBadgeVariants = cva(
  'inline-flex shrink-0 items-center justify-center rounded-2xl transition duration-300 ease-out group-hover:-rotate-6',
  {
    variants: {
      tone: {
        primary: 'bg-primary-500 text-on-primary',
        cyan: 'bg-accent-cyan/12 text-accent-cyan',
        emerald: 'bg-accent-emerald/12 text-accent-emerald',
        amber: 'bg-accent-amber/15 text-accent-amber',
        violet: 'bg-accent-violet/12 text-accent-violet',
      },
      size: {
        md: 'size-10 [&>svg]:size-5',
        lg: 'size-12 [&>svg]:size-6',
      },
    },
    defaultVariants: { tone: 'primary', size: 'md' },
  },
);

export interface IconBadgeProps
  extends Omit<ComponentProps<'span'>, 'children'>, VariantProps<typeof iconBadgeVariants> {
  readonly icon: HeroIconComponent;
}

/**
 * Icono decorativo en un cuadro con borde y fondo teñidos del tono. Tamaños: `md` (h-5) y `lg` (h-6).
 * Tonos: `primary`, `cyan`, `emerald`, `amber`, `violet`. Gira levemente con el hover del ancestro `group`.
 */
export function IconBadge({ icon: Icon, size, tone, className, ...props }: IconBadgeProps) {
  return (
    <span
      className={cn(iconBadgeVariants({ size, tone }), className)}
      aria-hidden="true"
      {...props}
    >
      <Icon />
    </span>
  );
}
