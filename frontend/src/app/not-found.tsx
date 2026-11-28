import type { Metadata } from 'next';
import { LegalPlaceholder } from '@/components/layout/legal-placeholder/LegalPlaceholder';

export const metadata: Metadata = {
  title: 'Página no encontrada',
  robots: { index: false },
};

export default function NotFound() {
  return (
    <LegalPlaceholder eyebrow="Error 404" title="No encontramos esta página">
      <p>Es posible que el enlace haya cambiado o que la página ya no exista.</p>
    </LegalPlaceholder>
  );
}
