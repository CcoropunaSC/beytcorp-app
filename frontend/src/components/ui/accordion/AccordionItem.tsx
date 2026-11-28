import ChevronDownIcon from '@heroicons/react/24/outline/ChevronDownIcon';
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
        'relative border-b border-line transition-colors duration-300',
        isOpen && 'border-b-primary-500/40',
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
      <span className="transition-colors group-hover:text-brand">{title}</span>
      <span
        aria-hidden="true"
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-full border transition duration-300 motion-reduce:transition-none',
          isOpen
            ? 'rotate-180 border-primary-500 bg-primary-500 text-on-primary'
            : 'border-line-strong text-body',
        )}
      >
        <ChevronDownIcon className="size-4" />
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
        <div className="max-w-3xl pr-14 pb-6 text-sm leading-relaxed text-body sm:text-base">
          {children}
        </div>
      </div>
    </div>
  );
}
