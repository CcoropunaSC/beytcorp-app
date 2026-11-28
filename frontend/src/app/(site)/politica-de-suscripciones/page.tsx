import type { Metadata } from 'next';
import { LegalPlaceholder } from '@/components/layout/legal-placeholder/LegalPlaceholder';
import { date } from '@/features/app/format';
import { LegalSections } from '@/components/layout/legal-document/LegalSections';
import { policyUpdatedOn, subscriptionPolicy } from '@/content/subscription-policy';

export const metadata: Metadata = {
  title: 'Política de suscripciones',
  description: 'Planes, renovaciones, período de gracia, cambios de plan y precios.',
  alternates: { canonical: '/politica-de-suscripciones' },
};

export default function SubscriptionPolicyPage() {
  return (
    <LegalPlaceholder eyebrow="Legal" title="Política de suscripciones">
      <p className="text-sm text-muted">Última actualización: {date(policyUpdatedOn)}.</p>
      <LegalSections sections={subscriptionPolicy} />
    </LegalPlaceholder>
  );
}
