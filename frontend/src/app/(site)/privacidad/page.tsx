import type { Metadata } from 'next';
import { LegalSections } from '@/components/layout/legal-document/LegalSections';
import { LegalPlaceholder } from '@/components/layout/legal-placeholder/LegalPlaceholder';
import { legalUpdatedOn, privacyPolicy } from '@/content/legal';
import { date } from '@/features/app/format';
import { env } from '@/lib/env';

export const metadata: Metadata = {
  title: 'Política de privacidad',
  description: 'Qué datos personales tratamos, para qué, con quién los compartimos y tus derechos.',
  alternates: { canonical: '/privacidad' },
};

export default function PrivacyPage() {
  return (
    <LegalPlaceholder eyebrow="Legal" title="Política de privacidad">
      <p className="text-sm text-muted">Última actualización: {date(legalUpdatedOn)}.</p>
      <LegalSections sections={privacyPolicy(env.NEXT_PUBLIC_CONTACT_EMAIL)} />
    </LegalPlaceholder>
  );
}
