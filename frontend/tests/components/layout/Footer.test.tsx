import GlobeAltIcon from '@heroicons/react/24/outline/GlobeAltIcon';
import { render, screen } from '@testing-library/react';
import { Footer, type FooterProps } from '@/components/layout/footer/Footer';

const props: FooterProps = {
  logo: { src: '/brand/logo-light.png', alt: 'Beytcorp', width: 180, height: 48 },
  description: 'Descripción',
  legalName: 'Beytcorp Solutions SAC',
  navItems: [{ label: 'Servicios', href: '/#servicios', sectionId: 'servicios' }],
  contact: {
    email: 'contacto@ejemplo.com',
    emailHref: 'mailto:contacto@ejemplo.com',
    whatsappLabel: '+51 999 999 999',
    whatsappHref: 'https://wa.me/51999999999?text=Hola',
  },
  social: [],
  legalLinks: [{ label: 'Política de privacidad', href: '/privacidad' }],
  year: 2026,
};

describe('Footer', () => {
  it('muestra el copyright con el año y la razón social', () => {
    render(<Footer {...props} />);
    expect(
      screen.getByText('© 2026 Beytcorp Solutions SAC. Todos los derechos reservados.'),
    ).toBeInTheDocument();
  });

  it('usa los datos de contacto recibidos', () => {
    render(<Footer {...props} />);
    expect(screen.getByRole('link', { name: /contacto@ejemplo.com/ })).toHaveAttribute(
      'href',
      'mailto:contacto@ejemplo.com',
    );
    expect(screen.getByRole('link', { name: /\+51 999 999 999/ })).toHaveAttribute(
      'href',
      props.contact.whatsappHref,
    );
  });

  it('solo muestra redes sociales si existen', () => {
    const { rerender } = render(<Footer {...props} />);
    expect(screen.queryByRole('list', { name: 'Redes sociales' })).not.toBeInTheDocument();
    rerender(
      <Footer
        {...props}
        social={[{ label: 'Sitio', href: 'https://x.com', icon: GlobeAltIcon }]}
      />,
    );
    expect(screen.getByRole('link', { name: 'Sitio' })).toBeInTheDocument();
  });

  it('enlaza las páginas legales', () => {
    render(<Footer {...props} />);
    expect(screen.getByRole('link', { name: 'Política de privacidad' })).toHaveAttribute(
      'href',
      '/privacidad',
    );
  });
});
