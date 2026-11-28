import { cva, type VariantProps } from 'class-variance-authority';

export const cardVariants = cva('relative isolate rounded-2xl transition duration-300', {
  variants: {
    variant: {
      // Siguen el tema de la sección: blanca en claro, carbón en oscuro.
      default: 'border border-line bg-surface-1 shadow-card',
      elevated: 'border border-line bg-surface-1 shadow-elevated',
      // Carbón con velo azul: tarjetas protagonistas (línea principal, vistas previas).
      featured: 'overflow-hidden border border-primary-400/25 surface-featured shadow-elevated',
      // Azul eléctrico pleno con cuadrícula, para CTA.
      accent: 'overflow-hidden border border-primary-300/30 surface-blue shadow-glow',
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
      className: 'hover:border-primary-400/60 hover:shadow-elevated',
    },
    {
      variant: ['featured', 'accent'],
      interactive: true,
      className: 'hover:border-primary-400/60 hover:shadow-glow',
    },
  ],
  defaultVariants: { variant: 'default', interactive: false },
});

export type CardVariants = VariantProps<typeof cardVariants>;
