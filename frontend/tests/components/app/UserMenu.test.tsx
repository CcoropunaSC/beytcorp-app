import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { UserMenu } from '@/components/app/UserMenu';
import { accountLinks } from '@/components/app/user-menu-model';

vi.mock('@/features/auth/actions', () => ({ logoutAction: vi.fn() }));

const USER = {
  name: 'Marcos Morales',
  email: 'admin@falcon.com',
  context: 'Falcon Group',
  area: 'portal' as const,
};

describe('menú de usuario', () => {
  it('el portal incluye su organización; la consola no', () => {
    expect(accountLinks('portal').map((l) => l.href)).toContain('/portal/cuenta');
    expect(accountLinks('admin').map((l) => l.href)).toEqual(['/cuenta/contrasena', '/']);
  });

  it('abre con clic, muestra la cuenta y cierra con Escape devolviendo el foco', async () => {
    render(<UserMenu user={USER} />);
    const trigger = screen.getByRole('button', { name: 'Cuenta de Marcos Morales' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('admin@falcon.com')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cambiar contraseña' })).toHaveAttribute(
      'href',
      '/cuenta/contrasena',
    );
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByText('admin@falcon.com')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('cierra con un clic fuera', async () => {
    render(
      <div>
        <p>fuera</p>
        <UserMenu user={USER} />
      </div>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Cuenta de Marcos Morales' }));
    await userEvent.click(screen.getByText('fuera'));
    expect(screen.queryByRole('button', { name: 'Cerrar sesión' })).not.toBeInTheDocument();
  });
});
