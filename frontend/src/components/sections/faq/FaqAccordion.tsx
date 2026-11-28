'use client';

import { Accordion } from '@/components/ui/accordion/Accordion';
import { AccordionItem } from '@/components/ui/accordion/AccordionItem';
import { useFaqStore } from '@/store/faq.store';
import type { FaqItem } from '@/types/content';

export interface FaqAccordionProps {
  readonly items: readonly FaqItem[];
}

/** Conecta el acordeón con `faq.store`: un solo panel abierto a la vez. */
export function FaqAccordion({ items }: FaqAccordionProps) {
  const openIndex = useFaqStore((s) => s.openIndex);
  const toggle = useFaqStore((s) => s.toggle);

  return (
    <Accordion>
      {items.map((item, index) => (
        <AccordionItem
          key={item.id}
          id={`faq-${item.id}`}
          title={item.question}
          isOpen={openIndex === index}
          onToggle={() => toggle(index)}
        >
          <p>{item.answer}</p>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
