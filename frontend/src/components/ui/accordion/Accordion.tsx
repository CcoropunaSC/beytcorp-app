import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

export type AccordionProps = ComponentProps<'div'>;

/** Contenedor de una lista de `AccordionItem`. El estado lo controla quien lo usa. */
export function Accordion({ className, ...props }: AccordionProps) {
  return <div className={cn('flex flex-col border-t border-line', className)} {...props} />;
}
