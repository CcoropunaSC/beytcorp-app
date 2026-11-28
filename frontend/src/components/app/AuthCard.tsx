import Link from 'next/link';
import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/layout/brand-logo/BrandLogo';
import { AuroraBackdrop } from '@/components/ui/aurora-backdrop/AuroraBackdrop';
import { site } from '@/content/site';

/** Tarjeta centrada para el ingreso y el cambio de contraseña. */
export function AuthCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main
      id="contenido"
      className="relative isolate flex min-h-dvh items-center justify-center bg-canvas px-4 py-16"
    >
      <AuroraBackdrop intensity="strong" />
      <div className="w-full max-w-md rounded-3xl border border-line bg-surface-1 p-8 shadow-elevated sm:p-10">
        <div className="mb-8 flex justify-center">
          <BrandLogo logo={site.logoOnDark} />
        </div>
        <h1 className="text-3xl font-semibold tracking-[-0.035em] text-ink">{title}</h1>
        <p className="mt-2 mb-6 text-sm text-body">{description}</p>
        {children}
        <p className="mt-6 text-center text-sm text-muted">
          <Link href="/" className="rounded-md focus-ring hover:text-ink">
            ← Volver al sitio
          </Link>
        </p>
      </div>
    </main>
  );
}
