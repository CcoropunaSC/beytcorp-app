import { cn } from '@/lib/cn';
import type { ProcessStep } from '@/types/content';

export interface ProcessStepItemProps extends Pick<ProcessStep, 'title' | 'description' | 'icon'> {
  readonly position: number;
  readonly isLast?: boolean;
}

/** Paso del proceso: número grande, icono, título y detalle, sobre una línea fina. */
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
        'group relative flex gap-6 border-t border-line py-8',
        'lg:flex-col lg:gap-10 lg:border-t-0 lg:border-l lg:px-6 lg:py-2',
        isLast && 'border-b lg:border-b-0',
        position === 1 && 'lg:border-l-0 lg:pl-0',
      )}
    >
      <p
        aria-hidden="true"
        className="w-14 shrink-0 font-display text-5xl leading-none font-semibold tracking-[-0.05em] text-brand transition-colors duration-300 group-hover:text-lime-300 lg:w-auto lg:text-7xl"
      >
        {label}
      </p>
      <div>
        <div className="flex items-center gap-2.5">
          <Icon aria-hidden="true" className="size-5 text-muted" />
          <h4 className="text-xl font-semibold tracking-tight text-ink">
            <span className="sr-only">Paso {position}: </span>
            {title}
          </h4>
        </div>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-body">{description}</p>
      </div>
    </li>
  );
}
