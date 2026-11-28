import { cva } from 'class-variance-authority';

/** Estilos compartidos por Input, Textarea y Select. */
export const fieldControlVariants = cva(
  'w-full rounded-xl border bg-surface-1 px-3.5 text-sm text-ink focus-ring transition duration-300 placeholder:text-muted hover:border-line-strong sm:text-base',
  {
    variants: {
      invalid: {
        true: 'border-danger',
        false: 'border-line focus-visible:border-primary-500',
      },
    },
    defaultVariants: { invalid: false },
  },
);
