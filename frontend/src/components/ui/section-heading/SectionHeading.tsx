import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

export interface SectionHeadingProps extends Omit<ComponentProps<'div'>, 'title'> {
  readonly eyebrow: string;
  readonly title: string;
  /** Id del título, para enlazarlo con `aria-labelledby` de la sección. */
  readonly titleId: string;
  readonly description?: string;
  readonly align?: 'center' | 'left';
  /** `h1` cuando la sección es el contenido principal de su página. */
  readonly as?: 'h1' | 'h2';
}

/** Encabezado de sección: eyebrow, `h2` grande y descripción. */
export function SectionHeading({
  eyebrow,
  title,
  titleId,
  description,
  align = 'center',
  as: Heading = 'h2',
  className,
  ...props
}: SectionHeadingProps) {
  const centered = align === 'center';
  return (
    <div
      className={cn('max-w-3xl', centered && 'mx-auto text-center [&>p]:mx-auto', className)}
      {...props}
    >
      <Eyebrow text={eyebrow} centered={centered} />
      <Heading
        id={titleId}
        className="mt-5 text-[2.125rem] leading-[1.05] font-semibold tracking-[-0.035em] text-balance text-ink sm:text-5xl lg:text-[3.5rem]"
      >
        {title}
      </Heading>
      {description ? (
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-pretty text-body sm:text-lg">
          {description}
        </p>
      ) : null}
    </div>
  );
}

interface EyebrowProps {
  readonly text: string;
  readonly centered: boolean;
}

function Eyebrow({ text, centered }: EyebrowProps) {
  return (
    <p
      className={cn(
        'inline-flex items-center gap-2.5 text-[0.8125rem] font-medium tracking-[0.08em] text-muted uppercase',
        centered && 'justify-center',
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-brand" />
      {text}
    </p>
  );
}
