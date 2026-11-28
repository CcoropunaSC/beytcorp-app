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
      className="relative isolate overflow-hidden bg-canvas pt-32 pb-20 theme-dark lg:pt-40"
    >
      <AuroraBackdrop intensity="strong" />
      <Container className="max-w-3xl">
        <Card className="bg-surface-1/80 p-6 backdrop-blur-md sm:p-10">
          <p className="font-mono text-xs tracking-[0.18em] text-brand uppercase">{eyebrow}</p>
          <h1 id="page-title" className="mt-3 text-3xl font-semibold tracking-tighter sm:text-4xl">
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
