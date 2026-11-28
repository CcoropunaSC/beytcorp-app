import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { PasswordInput } from '@/components/ui/input/PasswordInput';

describe('PasswordInput', () => {
  it('oculta la contraseña y el botón de ojo la muestra y la vuelve a ocultar', async () => {
    render(<PasswordInput id="password" name="password" label="Contraseña" />);
    const input = screen.getByLabelText('Contraseña');
    expect(input).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(input).toHaveAttribute('type', 'text');
    const hide = screen.getByRole('button', { name: 'Ocultar contraseña' });
    expect(hide).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(hide);
    expect(input).toHaveAttribute('type', 'password');
  });

  it('el botón no envía el formulario', () => {
    render(<PasswordInput id="p" label="Clave" />);
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
  });
});
