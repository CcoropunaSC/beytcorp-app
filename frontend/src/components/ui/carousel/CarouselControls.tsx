import ChevronLeftIcon from '@heroicons/react/24/outline/ChevronLeftIcon';
import ChevronRightIcon from '@heroicons/react/24/outline/ChevronRightIcon';
import { cn } from '@/lib/cn';
import { Button } from '../button/Button';

export interface CarouselControlsProps {
  readonly labels: readonly string[];
  readonly index: number;
  readonly onSelect: (index: number) => void;
  readonly onPrev: () => void;
  readonly onNext: () => void;
}

/** Selector por nombre de cada diapositiva y botones anterior/siguiente. */
export function CarouselControls({
  labels,
  index,
  onSelect,
  onPrev,
  onNext,
}: CarouselControlsProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <ul className="flex gap-1 overflow-x-auto rounded-xl border border-line bg-surface-2 p-1">
        {labels.map((label, i) => (
          <li key={label} className="shrink-0">
            <button
              type="button"
              onClick={() => onSelect(i)}
              aria-current={i === index ? 'true' : undefined}
              aria-label={`Mostrar ${label}`}
              className={cn(
                'rounded-lg px-3.5 py-1.5 text-sm font-medium whitespace-nowrap focus-ring transition duration-200',
                i === index
                  ? 'bg-surface-1 text-ink shadow-card ring-1 ring-line'
                  : 'text-body hover:text-ink',
              )}
            >
              {label}
            </button>
          </li>
        ))}
      </ul>
      <div className="flex shrink-0 gap-2">
        <Button variant="secondary" size="icon" aria-label="Anterior" onClick={onPrev}>
          <ChevronLeftIcon aria-hidden="true" className="size-5" />
        </Button>
        <Button variant="secondary" size="icon" aria-label="Siguiente" onClick={onNext}>
          <ChevronRightIcon aria-hidden="true" className="size-5" />
        </Button>
      </div>
    </div>
  );
}
