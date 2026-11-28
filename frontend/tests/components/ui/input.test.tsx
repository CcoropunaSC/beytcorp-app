import { render, screen } from '@testing-library/react';
import { Input } from '@/components/ui/input/Input';
import { Select } from '@/components/ui/input/Select';
import { Textarea } from '@/components/ui/input/Textarea';

describe('Campos de formulario', () => {
  it('Input asocia label y no marca error por defecto', () => {
    render(<Input id="name" label="Nombre" />);
    const input = screen.getByLabelText('Nombre');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).not.toHaveAttribute('aria-describedby');
  });

  it('Input con error usa aria-invalid y aria-describedby', () => {
    render(<Input id="email" label="Correo" error="Correo inválido" />);
    const input = screen.getByLabelText('Correo');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Correo inválido');
  });

  it('muestra la marca de opcional', () => {
    render(<Input id="company" label="Empresa" optional />);
    expect(screen.getByLabelText(/Empresa/)).toBeInTheDocument();
    expect(screen.getByText('(opcional)')).toBeInTheDocument();
  });

  it('Textarea y Select exponen el error accesible', () => {
    render(
      <>
        <Textarea id="msg" label="Mensaje" error="Muy corto" />
        <Select
          id="need"
          label="Necesidad"
          placeholder="Elige"
          options={[{ value: 'a', label: 'A' }]}
          error="Requerido"
        />
      </>,
    );
    expect(screen.getByLabelText('Mensaje')).toHaveAccessibleDescription('Muy corto');
    const select = screen.getByLabelText('Necesidad');
    expect(select).toHaveAccessibleDescription('Requerido');
    expect(screen.getAllByRole('option')).toHaveLength(2);
  });
});
