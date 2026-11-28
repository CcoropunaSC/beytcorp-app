import { AuroraBackdrop } from '@/components/ui/aurora-backdrop/AuroraBackdrop';
import { Container } from '@/components/ui/container/Container';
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
 * Contacto sin formulario: WhatsApp es el canal oficial y el correo, la alternativa. Los botones
 * «Cotiza tu proyecto» llevan aquí; los que tienen un mensaje propio abren WhatsApp directamente.
 */
export function ContactSection({ id, content, channels }: ContactSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={TITLE_ID}
      className="relative isolate scroll-mt-20 overflow-hidden bg-canvas py-20 theme-dark lg:py-28"
    >
      <AuroraBackdrop />
      <Container className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <SectionHeading
          eyebrow={content.eyebrow}
          title={content.title}
          titleId={TITLE_ID}
          description={content.description}
          align="left"
        />
        <ContactChannels {...channels} />
      </Container>
    </section>
  );
}
