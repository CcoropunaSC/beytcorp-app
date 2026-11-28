import ChartBarIcon from '@heroicons/react/24/outline/ChartBarIcon';
import { render } from '@testing-library/react';
import { IconBadge } from '@/components/ui/icon-badge/IconBadge';
import { SectionHeading } from '@/components/ui/section-heading/SectionHeading';

describe('IconBadge', () => {
  it('es decorativo (aria-hidden) y aplica el tamaño', () => {
    const { container } = render(<IconBadge icon={ChartBarIcon} size="lg" />);
    const badge = container.firstElementChild;
    expect(badge).toHaveAttribute('aria-hidden', 'true');
    expect(badge).toHaveClass('size-12');
    expect(badge?.querySelector('svg')).not.toBeNull();
  });
});

describe('SectionHeading', () => {
  it('renderiza un h2 con el id indicado', () => {
    const { getByRole } = render(
      <SectionHeading eyebrow="Servicios" title="Título" titleId="t1" />,
    );
    expect(getByRole('heading', { level: 2, name: 'Título' })).toHaveAttribute('id', 't1');
  });
});
