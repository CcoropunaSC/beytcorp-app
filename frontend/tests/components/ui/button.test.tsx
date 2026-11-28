import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '@/components/ui/button/Button';

describe('Button', () => {
  it('renderiza un button con type="button" por defecto', () => {
    render(<Button>Enviar</Button>);
    expect(screen.getByRole('button', { name: 'Enviar' })).toHaveAttribute('type', 'button');
  });

  it('con as="a" renderiza un enlace con el mismo estilo de foco', () => {
    render(
      <>
        <Button as="a" href="#contacto">
          Contacto
        </Button>
        <Button>Botón</Button>
      </>,
    );
    const link = screen.getByRole('link', { name: 'Contacto' });
    expect(link).toHaveAttribute('href', '#contacto');
    expect(link).toHaveClass('focus-ring');
    expect(screen.getByRole('button')).toHaveClass('focus-ring');
  });

  it('aplica variantes y combina className', () => {
    render(
      <Button variant="secondary" size="lg" className="mt-4">
        Ver
      </Button>,
    );
    const button = screen.getByRole('button');
    expect(button).toHaveClass('border-line-strong', 'h-12', 'mt-4');
  });

  it('dispara onClick y respeta disabled', async () => {
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Ok</Button>);
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
    rerender(
      <Button onClick={onClick} disabled>
        Ok
      </Button>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
