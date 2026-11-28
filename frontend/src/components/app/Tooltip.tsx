import { type ReactNode, useId } from 'react';

/**
 * Mensaje corto al pasar el cursor o enfocar con el teclado. Envuelve también botones
 * deshabilitados (que no reciben eventos del puntero): el contenedor recibe el foco y anuncia el
 * motivo con `aria-describedby`.
 */
export function Tooltip({ content, children }: { content: string; children: ReactNode }) {
  const id = useId();
  return (
    <span
      tabIndex={0}
      aria-describedby={id}
      className="group/tooltip relative inline-flex rounded-lg focus-ring"
    >
      {children}
      <span
        id={id}
        role="tooltip"
        className="pointer-events-none invisible absolute top-full right-0 z-30 mt-2 w-max max-w-64 rounded-lg border border-line bg-carbon-800 px-3 py-2 text-left text-xs leading-snug font-normal theme-dark text-ink opacity-0 shadow-elevated transition-opacity duration-150 group-focus-within/tooltip:visible group-focus-within/tooltip:opacity-100 group-hover/tooltip:visible group-hover/tooltip:opacity-100"
      >
        {content}
      </span>
    </span>
  );
}
