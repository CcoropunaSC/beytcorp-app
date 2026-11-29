import { AuroraBackdrop } from '@/components/ui/aurora-backdrop/AuroraBackdrop';
import { Reveal } from '@/components/ui/reveal/Reveal';
import type { ProcessContent } from '@/types/content';
import { ProcessStepItem } from './ProcessStepItem';

const TITLE_ID = 'process-title';

/**
 * «Cómo trabajamos» dentro de Nosotros: panel en tinta con el encabezado y los pasos (lista
 * vertical en móvil, cinco columnas en escritorio, con números grandes).
 */
export function AboutProcess({ content }: { content: ProcessContent }) {
  return (
    <Reveal className="relative isolate mt-16 overflow-hidden rounded-[2rem] bg-canvas p-7 theme-dark sm:p-12 lg:mt-20 lg:p-16">
      <AuroraBackdrop intensity="soft" />
      <div className="max-w-3xl">
        <p className="inline-flex items-center gap-2.5 text-[0.8125rem] font-medium tracking-[0.08em] text-muted uppercase">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-brand" />
          {content.eyebrow}
        </p>
        <h3
          id={TITLE_ID}
          className="mt-5 text-3xl leading-[1.05] font-semibold tracking-[-0.035em] text-balance text-ink sm:text-[2.75rem]"
        >
          {content.title}
        </h3>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-pretty text-body sm:text-lg">
          {content.description}
        </p>
      </div>
      <ol aria-labelledby={TITLE_ID} className="mt-12 grid lg:mt-16 lg:grid-cols-5">
        {content.steps.map((step, index) => (
          <ProcessStepItem
            key={step.id}
            position={index + 1}
            title={step.title}
            description={step.description}
            icon={step.icon}
            isLast={index === content.steps.length - 1}
          />
        ))}
      </ol>
    </Reveal>
  );
}
