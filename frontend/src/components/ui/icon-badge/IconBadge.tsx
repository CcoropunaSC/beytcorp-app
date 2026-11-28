import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import type { HeroIconComponent } from '@/types/hero-icon';

export const iconBadgeVariants = cva(
  'inline-flex shrink-0 items-center justify-center rounded-xl border transition duration-300 group-hover:-translate-y-0.5',
  {
    variants: {
      tone: {
        primary: 'border-primary-400/40 bg-primary-gradient text-on-primary shadow-glow-sm',
        cyan: 'border-accent-cyan/30 bg-accent-cyan/10 text-accent-cyan',
        emerald: 'border-signal-400/30 bg-signal-500/10 text-signal',
        amber: 'border-accent-amber/30 bg-accent-amber/10 text-accent-amber',
        violet: 'border-accent-violet/30 bg-accent-violet/10 text-accent-violet',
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
 * Tonos: `primary`, `cyan`, `emerald`, `amber`, `violet`. Se eleva con el hover del ancestro `group`.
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
