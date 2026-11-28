import type { ReactNode } from 'react';

/** Ícono de un botón (ya renderizado), con el tamaño estándar. */
export function ButtonIcon({ icon }: { icon?: ReactNode }) {
  if (!icon) return null;
  return (
    <span aria-hidden="true" className="contents [&>svg]:size-4">
      {icon}
    </span>
  );
}
