import ChartBarIcon from '@heroicons/react/24/outline/ChartBarIcon';
import { render, screen } from '@testing-library/react';
import { Badge } from '@/components/ui/badge/Badge';
import { IconBadge } from '@/components/ui/icon-badge/IconBadge';

describe('Badge', () => {
  it('soft usa un contorno neutro, adaptable al tema', () => {
    render(<Badge>Eyebrow</Badge>);
    expect(screen.getByText('Eyebrow')).toHaveClass('text-ink', 'border-line', 'bg-surface-1');
  });

  it('solid tiñe el fondo con el acento y usa texto legible', () => {
    render(
      <Badge appearance="solid" tone="amber" size="lg">
        Retail
      </Badge>,
    );
    expect(screen.getByText('Retail')).toHaveClass('bg-accent-amber/15', 'text-ink', 'px-3');
  });

  it('el punto usa el color del tono en ambas apariencias', () => {
    const { rerender } = render(
      <Badge tone="emerald" dot>
        Salud
      </Badge>,
    );
    const dot = () => screen.getByText('Salud').querySelector('[aria-hidden="true"]');
    expect(dot()).toHaveClass('bg-accent-emerald');
    rerender(
      <Badge appearance="solid" tone="emerald" dot>
        Salud
      </Badge>,
    );
    expect(dot()).toHaveClass('bg-accent-emerald');
  });
});

describe('IconBadge tonos', () => {
  it('tiñe con el primario por defecto y acepta acentos', () => {
    const { container, rerender } = render(<IconBadge icon={ChartBarIcon} />);
    expect(container.firstElementChild).toHaveClass('bg-primary-500', 'text-on-primary');
    rerender(<IconBadge icon={ChartBarIcon} tone="emerald" />);
    expect(container.firstElementChild).toHaveClass('bg-accent-emerald/12', 'text-accent-emerald');
  });
});
