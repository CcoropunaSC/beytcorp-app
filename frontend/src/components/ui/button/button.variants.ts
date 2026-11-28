import { cva, type VariantProps } from 'class-variance-authority';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap focus-ring transition duration-200 disabled:pointer-events-none disabled:opacity-60',
  {
    variants: {
      variant: {
        primary:
          'bg-primary-gradient text-on-primary shadow-glow-sm shadow-inset hover:-translate-y-px hover:shadow-glow hover:brightness-110',
        secondary:
          'border border-line-strong bg-surface-1/40 text-ink backdrop-blur-sm hover:border-ink/40 hover:bg-surface-2',
        inverse: 'bg-white text-carbon-900 hover:-translate-y-px hover:bg-primary-50',
        success:
          'bg-signal-500 text-on-accent hover:-translate-y-px hover:bg-signal-400 hover:shadow-[0_8px_24px_-10px_var(--color-glow-signal)]',
        ghost: 'text-body hover:bg-surface-2 hover:text-ink',
        link: 'rounded-md px-0 text-brand hover:text-ink',
      },
      size: {
        sm: 'h-9 px-3.5 text-sm',
        md: 'h-10 px-4 text-sm',
        lg: 'h-12 px-5 text-sm sm:text-base',
        icon: 'size-10',
      },
    },
    compoundVariants: [{ variant: 'link', className: 'h-auto px-0' }],
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export type ButtonVariants = VariantProps<typeof buttonVariants>;
