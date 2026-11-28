import type { Metadata } from 'next';
import { JsonLd } from '@/components/layout/json-ld/JsonLd';
import { AboutSection } from '@/components/sections/about/AboutSection';
import { ContactSection } from '@/components/sections/contact/ContactSection';
import { FaqSection } from '@/components/sections/faq/FaqSection';
import { HeroSection } from '@/components/sections/hero/HeroSection';
import { ProcessSection } from '@/components/sections/process/ProcessSection';
import { ServicesSection } from '@/components/sections/services/ServicesSection';
import { about } from '@/content/about';
import { contact } from '@/content/contact';
import { faq } from '@/content/faq';
import { hero } from '@/content/hero';
import { workProcess } from '@/content/process';
import { services } from '@/content/services';
import { site } from '@/content/site';
import { buildSimpleMailto, buildWhatsAppLink } from '@/features/contact/contact-links';
import { NEED_OPTIONS } from '@/features/contact/contact.schema';
import { SECTION_IDS } from '@/lib/constants';
import { env } from '@/lib/env';
import { buildFaqJsonLd, buildOrganizationJsonLd, buildServicesJsonLd } from '@/lib/seo';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

const email = env.NEXT_PUBLIC_CONTACT_EMAIL;
const whatsappHref = buildWhatsAppLink(
  { whatsappNumber: env.NEXT_PUBLIC_WHATSAPP_NUMBER },
  contact.whatsappMessage,
);

export default function HomePage() {
  return (
    <>
      <JsonLd
        data={[
          buildOrganizationJsonLd(site, email),
          buildServicesJsonLd(services.items, site),
          buildFaqJsonLd(faq.items),
        ]}
      />
      <HeroSection id={SECTION_IDS.hero} content={hero} />
      <ServicesSection id={SECTION_IDS.services} content={services} />
      <ProcessSection id={SECTION_IDS.process} content={workProcess} />
      <AboutSection id={SECTION_IDS.about} content={about} />
      <FaqSection id={SECTION_IDS.faq} content={faq} />
      <ContactSection
        id={SECTION_IDS.contact}
        content={contact}
        email={email}
        needOptions={NEED_OPTIONS}
        channels={{
          whatsapp: { label: contact.whatsappLabel, href: whatsappHref },
          email: {
            label: contact.emailLabel,
            address: email,
            href: buildSimpleMailto(email, 'Consulta desde la web'),
          },
        }}
      />
    </>
  );
}
