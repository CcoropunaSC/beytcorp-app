import { cn } from '@/lib/cn';
import type { ProcessStep } from '@/types/content';

export interface ProcessStepItemProps extends Pick<ProcessStep, 'title' | 'description' | 'icon'> {
  readonly position: number;
  readonly isLast?: boolean;
}

/** Paso de la línea de tiempo: marcador sobre la línea, índice monoespaciado, icono y detalle. */
export function ProcessStepItem({
  position,
  title,
  description,
  icon: Icon,
  isLast,
}: ProcessStepItemProps) {
  const label = String(position).padStart(2, '0');

  return (
    <li
      className={cn(
        'group relative border-l border-line-strong pb-10 pl-8',
        'lg:border-t lg:border-l-0 lg:pt-8 lg:pb-0 lg:pl-0',
        isLast && 'border-l-transparent pb-0 lg:border-l-transparent',
      )}
    >
      <span
        aria-hidden="true"
        className="absolute top-0 -left-[5px] size-2.5 rounded-full bg-primary-500 ring-4 ring-primary-500/15 lg:-top-[5px] lg:left-0"
      />
      <p className="font-mono text-xs text-muted">
        <span className="sr-only">Paso </span>
        {label}
      </p>
      <div className="mt-3 flex items-center gap-3">
        <Icon aria-hidden="true" className="size-5 text-brand" />
        <h3 className="text-lg font-semibold text-ink">{title}</h3>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-body">{description}</p>
    </li>
  );
}
