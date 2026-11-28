import PlusIcon from '@heroicons/react/24/outline/PlusIcon';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface AccordionItemProps {
  /** Base para los ids del botón y del panel (`<id>-trigger`, `<id>-panel`). */
  readonly id: string;
  readonly title: string;
  readonly isOpen: boolean;
  readonly onToggle: () => void;
  readonly children: ReactNode;
  /** Nivel del encabezado que envuelve al botón. */
  readonly headingLevel?: 'h3' | 'h4';
  readonly className?: string;
}

/**
 * Panel plegable accesible: `button` con `aria-expanded` y `aria-controls`.
 * El contenido siempre está en el HTML (SEO); cerrado queda `inert` y oculto visualmente.
 */
export function AccordionItem({
  id,
  title,
  isOpen,
  onToggle,
  children,
  headingLevel: Heading = 'h3',
  className,
}: AccordionItemProps) {
  const triggerId = `${id}-trigger`;
  const panelId = `${id}-panel`;

  return (
    <div
      className={cn(
        'relative rounded-2xl border border-line bg-surface-1 px-5 transition duration-300 sm:px-6',
        isOpen ? 'border-line-strong shadow-card' : 'hover:border-line-strong',
        className,
      )}
    >
      <Heading className="font-sans text-base font-medium sm:text-lg">
        <AccordionTrigger
          id={triggerId}
          panelId={panelId}
          title={title}
          isOpen={isOpen}
          onToggle={onToggle}
        />
      </Heading>
      <AccordionPanel id={panelId} triggerId={triggerId} isOpen={isOpen}>
        {children}
      </AccordionPanel>
    </div>
  );
}

interface AccordionTriggerProps extends Pick<AccordionItemProps, 'title' | 'isOpen' | 'onToggle'> {
  readonly id: string;
  readonly panelId: string;
}

function AccordionTrigger({ id, panelId, title, isOpen, onToggle }: AccordionTriggerProps) {
  return (
    <button
      type="button"
      id={id}
      aria-expanded={isOpen}
      aria-controls={panelId}
      onClick={onToggle}
      className="group flex w-full items-center justify-between gap-6 rounded-md py-5 text-left text-ink focus-ring"
    >
      <span className="font-medium">{title}</span>
      <span
        aria-hidden="true"
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-full transition duration-300 motion-reduce:transition-none',
          isOpen
            ? 'rotate-45 bg-ink text-canvas'
            : 'bg-surface-2 text-ink group-hover:bg-surface-3',
        )}
      >
        <PlusIcon className="size-4" />
      </span>
    </button>
  );
}

interface AccordionPanelProps extends Pick<AccordionItemProps, 'isOpen' | 'children'> {
  readonly id: string;
  readonly triggerId: string;
}

function AccordionPanel({ id, triggerId, isOpen, children }: AccordionPanelProps) {
  return (
    <div
      id={id}
      role="region"
      aria-labelledby={triggerId}
      inert={!isOpen}
      className={cn(
        'grid transition-[grid-template-rows] duration-300 motion-reduce:transition-none',
        isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
      )}
    >
      <div className="overflow-hidden">
        <div className="max-w-3xl pr-10 pb-6 text-sm leading-relaxed text-body sm:pr-14 sm:text-base">
          {children}
        </div>
      </div>
    </div>
  );
}
