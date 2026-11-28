import { Container } from '@/components/ui/container/Container';
import { Card } from '@/components/ui/card/Card';
import { SectionHeading } from '@/components/ui/section-heading/SectionHeading';
import { AuroraBackdrop } from '@/components/ui/aurora-backdrop/AuroraBackdrop';
import type { SelectOption } from '@/components/ui/input/Select';
import type { ContactContent } from '@/types/content';
import { ContactChannels, type ContactChannelsProps } from './ContactChannels';
import { ContactForm } from './ContactForm';

export interface ContactSectionProps {
  readonly id: string;
  readonly content: ContactContent;
  readonly email: string;
  readonly needOptions: readonly SelectOption[];
  readonly channels: Omit<ContactChannelsProps, 'title'>;
}

const TITLE_ID = 'contact-title';
const FORM_TITLE_ID = 'contact-form-title';

/**
 * Contacto en un solo paso: invitación, canales y formulario (mailto) juntos. Los botones
 * «Cotiza tu proyecto» llevan aquí y el formulario ya está a la vista.
 */
export function ContactSection({ id, content, email, needOptions, channels }: ContactSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={TITLE_ID}
      className="relative isolate scroll-mt-20 overflow-hidden bg-canvas py-20 theme-dark lg:py-28"
    >
      <AuroraBackdrop />
      <Container className="grid gap-10 lg:grid-cols-5 lg:gap-12">
        <div className="flex flex-col gap-8 lg:col-span-2">
          <div>
            <SectionHeading
              eyebrow={content.eyebrow}
              title={content.title}
              titleId={TITLE_ID}
              description={content.description}
              align="left"
            />
            <p className="mt-3 text-sm leading-relaxed text-muted">{content.formNote}</p>
          </div>
          <ContactChannels title={content.channelsTitle} {...channels} />
        </div>
        <Card className="p-6 sm:p-8 lg:col-span-3">
          <h3 id={FORM_TITLE_ID} className="mb-6 text-xl font-semibold tracking-tight">
            {content.formTitle}
          </h3>
          <ContactForm email={email} needOptions={needOptions} titleId={FORM_TITLE_ID} />
        </Card>
      </Container>
    </section>
  );
}
