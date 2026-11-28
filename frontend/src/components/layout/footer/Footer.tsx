import Link from 'next/link';
import { Container } from '@/components/ui/container/Container';
import type { BrandLogo as BrandLogoData, LinkItem, NavItem, SocialLink } from '@/types/navigation';
import { BrandLogo } from '../brand-logo/BrandLogo';
import { FooterColumn } from './FooterColumn';
import { FooterContactList, type FooterContact } from './FooterContactList';
import { FooterSocial } from './FooterSocial';
import { footerLinkClass } from './footer.styles';

export interface FooterProps {
  readonly logo: BrandLogoData;
  readonly description: string;
  readonly legalName: string;
  readonly navItems: readonly NavItem[];
  readonly contact: FooterContact;
  readonly social: readonly SocialLink[];
  readonly legalLinks: readonly LinkItem[];
  readonly year: number;
}

/** Pie de página en tinta: marca, anclas, contacto, redes y enlaces legales. */
export function Footer({ logo, description, navItems, contact, social, ...legal }: FooterProps) {
  return (
    <footer className="bg-canvas theme-dark text-body">
      <Container className="grid gap-12 pt-20 pb-14 md:grid-cols-2 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-6">
          <BrandLogo logo={logo} className="self-start" />
          <p className="max-w-sm text-lg leading-relaxed text-body">{description}</p>
          {social.length > 0 ? <FooterSocial social={social} /> : null}
        </div>
        <FooterColumn title="Navegación" className="lg:col-span-3">
          {navItems.map((item) => (
            <li key={item.sectionId}>
              <a href={item.href} className={footerLinkClass}>
                {item.label}
              </a>
            </li>
          ))}
        </FooterColumn>
        <FooterColumn title="Contacto" className="lg:col-span-3">
          <FooterContactList contact={contact} />
        </FooterColumn>
      </Container>
      <FooterBottom {...legal} />
    </footer>
  );
}

type FooterBottomProps = Pick<FooterProps, 'legalName' | 'legalLinks' | 'year'>;

function FooterBottom({ legalName, legalLinks, year }: FooterBottomProps) {
  return (
    <div>
      <Container className="flex flex-col gap-4 border-t border-line py-6 text-sm text-body sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {year} {legalName}. Todos los derechos reservados.
        </p>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {legalLinks.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className={footerLinkClass}>
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </div>
  );
}
