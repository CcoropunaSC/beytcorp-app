import { cva } from 'class-variance-authority';

/** Estilos compartidos por Input, Textarea y Select. */
export const fieldControlVariants = cva(
  'w-full rounded-lg border bg-surface-2 px-3.5 text-sm text-ink focus-ring transition duration-300 placeholder:text-muted hover:border-line-strong sm:text-base',
  {
    variants: {
      invalid: {
        true: 'border-danger',
        false: 'border-line focus-visible:border-primary-400 focus-visible:bg-surface-1',
      },
    },
    defaultVariants: { invalid: false },
  },
);
