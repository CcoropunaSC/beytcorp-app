import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

export interface SectionHeadingProps extends Omit<ComponentProps<'div'>, 'title'> {
  readonly eyebrow: string;
  readonly title: string;
  /** Id del título, para enlazarlo con `aria-labelledby` de la sección. */
  readonly titleId: string;
  readonly description?: string;
  readonly align?: 'center' | 'left';
  /** Número de sección que se muestra en el eyebrow (`01`, `02`…). */
  readonly index?: number;
  /** `h1` cuando la sección es el contenido principal de su página. */
  readonly as?: 'h1' | 'h2';
}

/** Encabezado de sección: eyebrow monoespaciado con índice, `h2` y descripción. */
export function SectionHeading({
  eyebrow,
  title,
  titleId,
  description,
  align = 'center',
  index,
  as: Heading = 'h2',
  className,
  ...props
}: SectionHeadingProps) {
  const centered = align === 'center';
  return (
    <div className={cn('max-w-3xl', centered && 'mx-auto text-center', className)} {...props}>
      <Eyebrow text={eyebrow} index={index} centered={centered} />
      <Heading
        id={titleId}
        className="mt-4 text-3xl font-semibold tracking-tight text-balance text-ink sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]"
      >
        {title}
      </Heading>
      {description ? (
        <p className="mt-4 text-base leading-relaxed text-pretty text-body sm:text-lg">
          {description}
        </p>
      ) : null}
    </div>
  );
}

interface EyebrowProps {
  readonly text: string;
  readonly index?: number;
  readonly centered: boolean;
}

function Eyebrow({ text, index, centered }: EyebrowProps) {
  return (
    <p
      className={cn(
        'inline-flex items-center gap-3 font-mono text-xs tracking-[0.18em] text-brand uppercase',
        centered && 'justify-center',
      )}
    >
      {index ? (
        <span aria-hidden="true" className="text-muted">
          {String(index).padStart(2, '0')}
        </span>
      ) : null}
      <span aria-hidden="true" className="h-px w-6 bg-current opacity-50" />
      {text}
    </p>
  );
}
