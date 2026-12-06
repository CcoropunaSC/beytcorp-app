import { Button } from '@/components/ui/button/Button';
import { Card } from '@/components/ui/card/Card';
import { saasCopy } from '@/features/catalog/copy';
import { SECTION_IDS } from '@/lib/constants';

export interface SaasNoticeProps {
  /** `empty`: no hay SaaS publicados; `unavailable`: la central no respondió. */
  readonly kind: 'empty' | 'unavailable';
}

/** Aviso en lugar de las soluciones: nunca se muestran SaaS que no vengan de la central. */
export function SaasNotice({ kind }: SaasNoticeProps) {
  const { title, description } = saasCopy[kind];
  return (
    <Card
      className="flex flex-col items-start gap-4 p-6 sm:p-9"
      role={kind === 'unavailable' ? 'alert' : 'status'}
    >
      <h2 className="text-2xl font-semibold tracking-[-0.03em] text-ink">{title}</h2>
      <p className="max-w-2xl text-base leading-relaxed text-body">{description}</p>
      <Button as="a" href={`/#${SECTION_IDS.contact}`} variant="contrast">
        {saasCopy.contactLabel}
      </Button>
    </Card>
  );
}
