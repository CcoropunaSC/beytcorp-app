import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CredentialsCard, credentialsMessage } from '@/components/app/CredentialsCard';

const credentials = { name: 'Ana', email: 'ana@empresa.pe', password: 'Kx7mPq2wRt9a' };

describe('credenciales emitidas', () => {
  it('el mensaje incluye el ingreso, el correo y la contraseña', () => {
    const message = credentialsMessage(credentials, 'https://beytcorp.pe/ingresar');
    expect(message).toContain('https://beytcorp.pe/ingresar');
    expect(message).toContain('ana@empresa.pe');
    expect(message).toContain('Kx7mPq2wRt9a');
  });

  it('copia la contraseña y avisa que no se volverá a mostrar', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    const onDone = vi.fn();
    render(<CredentialsCard credentials={credentials} onDone={onDone} />);
    expect(screen.getByText(/no se volverá a mostrar/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Copiar contraseña temporal' }));
    expect(writeText).toHaveBeenCalledWith('Kx7mPq2wRt9a');
    expect(await screen.findByText('Copiado')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Listo' }));
    expect(onDone).toHaveBeenCalled();
  });
});
