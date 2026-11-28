import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

export const badgeVariants = cva(
  'inline-flex items-center gap-2 rounded-full border font-mono font-medium tracking-wider uppercase',
  {
    variants: {
      appearance: {
        soft: 'border-primary-400/30 bg-primary-500/10 text-brand backdrop-blur-sm',
        solid: 'border-transparent shadow-md',
      },
      tone: {
        primary: '',
        cyan: '',
        emerald: '',
        amber: '',
        violet: '',
      },
      size: {
        sm: 'px-3 py-1 text-[0.6875rem]',
        lg: 'px-3.5 py-1.5 text-xs',
      },
    },
    compoundVariants: [
      {
        appearance: 'solid',
        tone: 'primary',
        className: 'bg-primary-gradient text-on-primary shadow-primary-500/40',
      },
      {
        appearance: 'solid',
        tone: 'cyan',
        className: 'bg-accent-cyan text-on-accent shadow-accent-cyan/40',
      },
      {
        appearance: 'solid',
        tone: 'emerald',
        className: 'bg-accent-emerald text-on-accent shadow-accent-emerald/40',
      },
      {
        appearance: 'solid',
        tone: 'amber',
        className: 'bg-accent-amber text-on-accent shadow-accent-amber/40',
      },
      {
        appearance: 'solid',
        tone: 'violet',
        className: 'bg-accent-violet text-on-primary shadow-accent-violet/40',
      },
    ],
    defaultVariants: { appearance: 'soft', tone: 'primary', size: 'sm' },
  },
);

const dotTone = {
  primary: 'bg-primary-400',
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
 * Etiqueta monoespaciada en forma de píldora. `appearance`: `soft` (contorno azul, punto verde
 * "en línea") o `solid` (relleno vivo).
 * Tonos: `primary`, `cyan`, `emerald`, `amber`, `violet`. Tamaños `sm` y `lg`.
 */
export function Badge({ appearance, tone, size, dot, className, children, ...props }: BadgeProps) {
  const isSolid = appearance === 'solid';
  return (
    <span className={cn(badgeVariants({ appearance, tone, size }), className)} {...props}>
      {dot ? (
        <span
          aria-hidden="true"
          className={cn(
            'size-2 rounded-full motion-safe:animate-pulse-dot',
            isSolid ? 'bg-current' : dotTone[tone ?? 'primary'],
          )}
        />
      ) : null}
      {children}
    </span>
  );
}
