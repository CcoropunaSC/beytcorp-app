import { cva, type VariantProps } from 'class-variance-authority';

export const buttonVariants = cva(
  'group/btn inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap focus-ring transition duration-200 ease-out active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60',
  {
    variants: {
      variant: {
        primary: 'bg-primary-500 text-on-primary shadow-glow-sm hover:bg-primary-600',
        secondary:
          'border border-line-strong bg-surface-1 text-ink hover:border-ink/30 hover:bg-surface-2',
        // Contraste máximo con el fondo: tinta sobre papel, papel sobre tinta.
        contrast: 'bg-ink text-canvas hover:opacity-90',
        inverse: 'bg-white text-carbon-900 hover:bg-primary-50',
        success: 'bg-whatsapp text-carbon-950 hover:brightness-95',
        ghost: 'text-body hover:bg-surface-2 hover:text-ink',
        link: 'rounded-md px-0 text-brand hover:text-ink',
      },
      size: {
        sm: 'h-9 px-4 text-sm',
        md: 'h-10 px-5 text-sm',
        lg: 'h-12 px-6 text-[0.9375rem]',
        icon: 'size-10',
      },
    },
    compoundVariants: [{ variant: 'link', className: 'h-auto px-0 active:scale-100' }],
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export type ButtonVariants = VariantProps<typeof buttonVariants>;
