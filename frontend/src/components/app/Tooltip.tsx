import { type ReactNode, useId } from 'react';
import { cn } from '@/lib/cn';

/**
 * Mensaje corto al pasar el cursor o enfocar con el teclado. Envuelve también botones
 * deshabilitados (que no reciben eventos del puntero): el contenedor recibe el foco y anuncia el
 * motivo con `aria-describedby`.
 */
export function Tooltip({
  content,
  children,
  align = 'end',
}: {
  content: string;
  children: ReactNode;
  /** Borde del disparador con el que se alinea el mensaje (`start` si está a la izquierda). */
  align?: 'start' | 'end';
}) {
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
        className={cn(
          align === 'start' ? 'left-0' : 'right-0',
          'pointer-events-none invisible absolute top-full z-30 mt-2 w-max max-w-64 rounded-lg border border-line bg-carbon-800 px-3 py-2 text-left text-xs leading-snug font-normal theme-dark text-ink opacity-0 shadow-elevated transition-opacity duration-150 group-focus-within/tooltip:visible group-focus-within/tooltip:opacity-100 group-hover/tooltip:visible group-hover/tooltip:opacity-100',
        )}
      >
        {content}
      </span>
    </span>
  );
}
