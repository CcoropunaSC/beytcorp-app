import type { Metadata } from 'next';
import { LegalSections } from '@/components/layout/legal-document/LegalSections';
import { LegalPlaceholder } from '@/components/layout/legal-placeholder/LegalPlaceholder';
import { legalUpdatedOn, termsAndConditions } from '@/content/legal';
import { date } from '@/features/app/format';
import { env } from '@/lib/env';

export const metadata: Metadata = {
  title: 'Términos y condiciones',
  description: 'Condiciones de uso del sitio, del portal de clientes y de las soluciones SaaS.',
  alternates: { canonical: '/terminos' },
};

export default function TermsPage() {
  return (
    <LegalPlaceholder eyebrow="Legal" title="Términos y condiciones">
      <p className="text-sm text-muted">Última actualización: {date(legalUpdatedOn)}.</p>
      <LegalSections sections={termsAndConditions(env.NEXT_PUBLIC_CONTACT_EMAIL)} />
    </LegalPlaceholder>
  );
}
