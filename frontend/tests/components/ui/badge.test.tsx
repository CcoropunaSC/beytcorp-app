import ChartBarIcon from '@heroicons/react/24/outline/ChartBarIcon';
import { render, screen } from '@testing-library/react';
import { Badge } from '@/components/ui/badge/Badge';
import { IconBadge } from '@/components/ui/icon-badge/IconBadge';

describe('Badge', () => {
  it('soft usa el contorno de marca, adaptable al tema', () => {
    render(<Badge>Eyebrow</Badge>);
    expect(screen.getByText('Eyebrow')).toHaveClass('text-brand', 'border-primary-400/30');
  });

  it('solid rellena con el acento y usa texto legible', () => {
    render(
      <Badge appearance="solid" tone="amber" size="lg">
        Retail
      </Badge>,
    );
    expect(screen.getByText('Retail')).toHaveClass('bg-accent-amber', 'text-on-accent', 'px-3.5');
  });

  it('el punto usa el tono en soft y el color del texto en solid', () => {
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
    expect(dot()).toHaveClass('bg-current');
  });
});

describe('IconBadge tonos', () => {
  it('tiñe con el primario por defecto y acepta acentos', () => {
    const { container, rerender } = render(<IconBadge icon={ChartBarIcon} />);
    expect(container.firstElementChild).toHaveClass('bg-primary-gradient', 'text-on-primary');
    rerender(<IconBadge icon={ChartBarIcon} tone="emerald" />);
    expect(container.firstElementChild).toHaveClass('bg-signal-500/10', 'text-signal');
  });
});
