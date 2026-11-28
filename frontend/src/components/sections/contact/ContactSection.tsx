import { AuroraBackdrop } from '@/components/ui/aurora-backdrop/AuroraBackdrop';
import { Container } from '@/components/ui/container/Container';
import { Reveal } from '@/components/ui/reveal/Reveal';
import { SectionHeading } from '@/components/ui/section-heading/SectionHeading';
import type { ContactContent } from '@/types/content';
import { ContactChannels, type ContactChannelsProps } from './ContactChannels';

export interface ContactSectionProps {
  readonly id: string;
  readonly content: Pick<ContactContent, 'eyebrow' | 'title' | 'description'>;
  readonly channels: ContactChannelsProps;
}

const TITLE_ID = 'contact-title';

/**
 * Contacto sin formulario, en un panel cobalto: invitación a la izquierda y WhatsApp (con el
 * correo debajo) a la derecha. Los CTA con mensaje propio abren WhatsApp directamente.
 */
export function ContactSection({ id, content, channels }: ContactSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={TITLE_ID}
      className="scroll-mt-20 bg-canvas-alt pb-24 lg:pb-32"
    >
      <Container>
        <Reveal className="relative isolate grid gap-12 overflow-hidden rounded-[2rem] surface-blue p-8 sm:p-12 lg:grid-cols-2 lg:items-end lg:gap-16 lg:p-16">
          <AuroraBackdrop intensity="soft" className="opacity-40" />
          <SectionHeading
            eyebrow={content.eyebrow}
            title={content.title}
            titleId={TITLE_ID}
            description={content.description}
            align="left"
          />
          <ContactChannels {...channels} />
        </Reveal>
      </Container>
    </section>
  );
}
