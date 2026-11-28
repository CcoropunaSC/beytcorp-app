import ArrowLeftIcon from '@heroicons/react/24/outline/ArrowLeftIcon';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { buttonVariants } from '@/components/ui/button/button.variants';
import { Container } from '@/components/ui/container/Container';
import { AuroraBackdrop } from '@/components/ui/aurora-backdrop/AuroraBackdrop';
import { Card } from '@/components/ui/card/Card';

export interface LegalPlaceholderProps {
  readonly eyebrow: string;
  readonly title: string;
  readonly children: ReactNode;
  readonly backLabel?: string;
}

/** Página simple de texto (legales y 404) con enlace de vuelta al inicio. */
export function LegalPlaceholder({
  eyebrow,
  title,
  children,
  backLabel = 'Volver al inicio',
}: LegalPlaceholderProps) {
  return (
    <section
      aria-labelledby="page-title"
      className="relative isolate overflow-hidden bg-canvas pt-32 pb-24 lg:pt-40"
    >
      <AuroraBackdrop intensity="strong" />
      <Container className="max-w-3xl">
        <Card className="p-6 sm:p-12">
          <p className="inline-flex items-center gap-2.5 text-[0.8125rem] font-medium tracking-[0.08em] text-muted uppercase">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-brand" />
            {eyebrow}
          </p>
          <h1
            id="page-title"
            className="mt-4 text-4xl leading-[1.05] font-semibold tracking-[-0.04em] sm:text-5xl"
          >
            {title}
          </h1>
          <div className="mt-6 flex flex-col gap-4 leading-relaxed text-body">{children}</div>
          <Link href="/" className={buttonVariants({ variant: 'secondary', className: 'mt-10' })}>
            <ArrowLeftIcon aria-hidden="true" className="size-5" />
            {backLabel}
          </Link>
        </Card>
      </Container>
    </section>
  );
}
