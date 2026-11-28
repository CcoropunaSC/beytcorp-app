import type { ReactNode } from 'react';
import { Footer } from '@/components/layout/footer/Footer';
import { Navbar } from '@/components/layout/navbar/Navbar';
import { SkipLink } from '@/components/layout/skip-link/SkipLink';
import { WhatsAppFab } from '@/components/ui/whatsapp/WhatsAppFab';
import { contact } from '@/content/contact';
import { navigation } from '@/content/navigation';
import { site } from '@/content/site';
import { buildSimpleMailto, formatPhoneNumber } from '@/features/contact/contact-links';
import { contactConfig, whatsappLink } from '@/lib/contact';
import { MAIN_CONTENT_ID } from '@/lib/constants';

/** Sitio público: navbar, contenido, footer y el botón fijo de WhatsApp. */
export default function SiteLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <SkipLink targetId={MAIN_CONTENT_ID} />
      <Navbar
        logo={site.logoOnDark}
        items={navigation.main}
        featured={navigation.featured}
      />
      <main id={MAIN_CONTENT_ID} tabIndex={-1} className="outline-none">
        {children}
      </main>
      <Footer
        logo={site.logoOnDark}
        description={site.tagline}
        legalName={site.legalName}
        navItems={navigation.main}
        social={site.social}
        legalLinks={site.legalLinks}
        year={new Date().getFullYear()}
        contact={{
          email: contactConfig.email,
          emailHref: buildSimpleMailto(contactConfig.email),
          whatsappLabel: formatPhoneNumber(contactConfig.whatsappNumber),
          whatsappHref: whatsappLink(contact.whatsappMessage),
        }}
      />
      <WhatsAppFab href={whatsappLink(contact.whatsappMessage)} />
    </>
  );
}
