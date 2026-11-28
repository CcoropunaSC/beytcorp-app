import { cn } from '@/lib/cn';

const intensityClass = {
  strong: 'bg-aurora',
  soft: 'bg-aurora-soft',
  light: 'bg-aurora-light',
} as const;

export interface AuroraBackdropProps {
  /** `strong` para portadas oscuras, `soft` para secciones oscuras de apoyo, `light` para claras. */
  readonly intensity?: keyof typeof intensityClass;
  readonly className?: string;
}

/**
 * Fondo decorativo con halos azules de distinto tamaño y posición (sin patrones repetidos).
 * El contenedor debe tener `relative isolate`.
 */
export function AuroraBackdrop({ intensity = 'soft', className }: AuroraBackdropProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 -z-10',
        intensityClass[intensity],
        className,
      )}
    />
  );
}
