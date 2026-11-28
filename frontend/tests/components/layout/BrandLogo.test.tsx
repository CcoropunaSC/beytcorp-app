import { render, screen } from '@testing-library/react';
import { BrandLogo } from '@/components/layout/brand-logo/BrandLogo';

const logo = { src: '/brand/logo-light.png', alt: 'Beytcorp', width: 292, height: 474 };

describe('BrandLogo', () => {
  it('con nombre visible, el enlace toma el texto y la imagen es decorativa', () => {
    const { container } = render(<BrandLogo logo={{ ...logo, wordmark: 'Beytcorp' }} />);
    expect(screen.getByRole('link', { name: 'Beytcorp' })).toHaveAttribute('href', '/');
    expect(container.querySelector('img')).toHaveAttribute('alt', '');
  });

  it('sin nombre visible, la imagen lleva el texto alternativo', () => {
    render(<BrandLogo logo={logo} />);
    expect(screen.getByRole('img', { name: 'Beytcorp' })).toBeInTheDocument();
  });

  it('respeta las dimensiones reales del isotipo', () => {
    const { container } = render(<BrandLogo logo={logo} />);
    const img = container.querySelector('img');
    expect(img).toHaveAttribute('width', '292');
    expect(img).toHaveAttribute('height', '474');
  });
});
