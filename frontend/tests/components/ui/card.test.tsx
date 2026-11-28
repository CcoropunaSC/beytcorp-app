import { render, screen } from '@testing-library/react';
import { Card } from '@/components/ui/card/Card';

describe('Card', () => {
  it('por defecto es una superficie blanca con borde fino, sin desenfoque', () => {
    render(<Card data-testid="card">Hola</Card>);
    const card = screen.getByTestId('card');
    expect(card).toHaveClass('bg-surface-1', 'border-line', 'rounded-3xl');
    expect(card.className).not.toMatch(/backdrop-blur|glass/);
  });

  it('elevated usa una sombra más marcada', () => {
    render(<Card data-testid="card" variant="elevated" />);
    const card = screen.getByTestId('card');
    expect(card).toHaveClass('shadow-elevated');
    expect(card).not.toHaveClass('shadow-card');
  });

  it('featured es la superficie en tinta', () => {
    render(<Card data-testid="card" variant="featured" />);
    expect(screen.getByTestId('card')).toHaveClass('surface-featured', 'shadow-elevated');
  });

  it('accent usa la superficie cobalto', () => {
    render(<Card data-testid="card" variant="accent" />);
    expect(screen.getByTestId('card')).toHaveClass('surface-blue', 'shadow-elevated');
  });

  it('ninguna variante usa los efectos espaciales anteriores', () => {
    for (const variant of ['default', 'elevated', 'featured', 'accent'] as const) {
      const { container } = render(<Card variant={variant} />);
      expect((container.firstElementChild as HTMLElement).className).not.toMatch(/sparkle|stars/);
    }
  });

  it('interactive añade el hover según la variante', () => {
    render(<Card data-testid="card" interactive />);
    expect(screen.getByTestId('card')).toHaveClass(
      'hover:border-line-strong',
      'hover:-translate-y-1',
    );
  });

  it('pasa atributos nativos', () => {
    render(<Card id="x" aria-label="Panel" />);
    expect(screen.getByLabelText('Panel')).toHaveAttribute('id', 'x');
  });
});
