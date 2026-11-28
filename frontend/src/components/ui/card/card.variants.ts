import { cva, type VariantProps } from 'class-variance-authority';

export const cardVariants = cva('relative isolate rounded-3xl transition duration-300 ease-out', {
  variants: {
    variant: {
      // Siguen el tema de la sección: blanca en papel, grafito en tinta.
      default: 'border border-line bg-surface-1 shadow-card',
      elevated: 'border border-line bg-surface-1 shadow-elevated',
      // Tinta sólida: tarjetas protagonistas.
      featured: 'overflow-hidden surface-featured shadow-elevated',
      // Cobalto sólido, para CTA.
      accent: 'overflow-hidden surface-blue shadow-elevated',
    },
    interactive: {
      true: 'hover:-translate-y-1',
      false: '',
    },
  },
  compoundVariants: [
    {
      variant: ['default', 'elevated'],
      interactive: true,
      className: 'hover:border-line-strong hover:shadow-elevated',
    },
  ],
  defaultVariants: { variant: 'default', interactive: false },
});

export type CardVariants = VariantProps<typeof cardVariants>;
