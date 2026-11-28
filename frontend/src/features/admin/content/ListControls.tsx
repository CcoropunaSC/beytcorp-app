'use client';

import ArrowDownIcon from '@heroicons/react/24/outline/ArrowDownIcon';
import ArrowUpIcon from '@heroicons/react/24/outline/ArrowUpIcon';
import TrashIcon from '@heroicons/react/24/outline/TrashIcon';

const BUTTON =
  'grid size-9 place-items-center rounded-lg border border-line text-body focus-ring hover:text-ink disabled:opacity-30';

/** Subir, bajar y quitar un elemento de una lista editable. */
export function ListControls({
  label,
  index,
  total,
  onMove,
  onRemove,
}: {
  label: string;
  index: number;
  total: number;
  onMove: (delta: number) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex gap-2">
      <button type="button" className={BUTTON} disabled={index === 0} onClick={() => onMove(-1)}>
        <ArrowUpIcon aria-hidden="true" className="size-4" />
        <span className="sr-only">Subir {label}</span>
      </button>
      <button
        type="button"
        className={BUTTON}
        disabled={index === total - 1}
        onClick={() => onMove(1)}
      >
        <ArrowDownIcon aria-hidden="true" className="size-4" />
        <span className="sr-only">Bajar {label}</span>
      </button>
      <button type="button" className={BUTTON} onClick={onRemove}>
        <TrashIcon aria-hidden="true" className="size-4" />
        <span className="sr-only">Quitar {label}</span>
      </button>
    </div>
  );
}
