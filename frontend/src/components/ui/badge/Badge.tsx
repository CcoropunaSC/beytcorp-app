import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

export const badgeVariants = cva('inline-flex items-center gap-2 rounded-full border font-medium', {
  variants: {
    appearance: {
      soft: 'border-line bg-surface-1 text-ink',
      solid: 'border-transparent',
    },
    tone: {
      primary: '',
      cyan: '',
      emerald: '',
      amber: '',
      violet: '',
    },
    size: {
      sm: 'px-2.5 py-0.5 text-xs',
      lg: 'px-3 py-1 text-[0.8125rem]',
    },
  },
  compoundVariants: [
    {
      appearance: 'solid',
      tone: 'primary',
      className: 'bg-primary-500/10 text-brand',
    },
    {
      appearance: 'solid',
      tone: 'cyan',
      className: 'bg-accent-cyan/12 text-ink',
    },
    {
      appearance: 'solid',
      tone: 'emerald',
      className: 'bg-accent-emerald/12 text-ink',
    },
    {
      appearance: 'solid',
      tone: 'amber',
      className: 'bg-accent-amber/15 text-ink',
    },
    {
      appearance: 'solid',
      tone: 'violet',
      className: 'bg-accent-violet/12 text-ink',
    },
  ],
  defaultVariants: { appearance: 'soft', tone: 'primary', size: 'sm' },
});

const dotTone = {
  primary: 'bg-primary-500',
  cyan: 'bg-accent-cyan',
  emerald: 'bg-accent-emerald',
  amber: 'bg-accent-amber',
  violet: 'bg-accent-violet',
} as const;

export interface BadgeProps extends ComponentProps<'span'>, VariantProps<typeof badgeVariants> {
  /** Muestra un punto pulsante antes del texto. */
  readonly dot?: boolean;
}

/**
 * Etiqueta en forma de píldora. `appearance`: `soft` (contorno neutro) o `solid` (fondo teñido
 * del tono, con punto de color).
 * Tonos: `primary`, `cyan`, `emerald`, `amber`, `violet`. Tamaños `sm` y `lg`.
 */
export function Badge({ appearance, tone, size, dot, className, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ appearance, tone, size }), className)} {...props}>
      {dot ? (
        <span
          aria-hidden="true"
          className={cn(
            'size-2 rounded-full motion-safe:animate-pulse-dot',
            dotTone[tone ?? 'primary'],
          )}
        />
      ) : null}
      {children}
    </span>
  );
}
