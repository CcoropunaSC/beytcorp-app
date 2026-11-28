import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { ConfirmAction } from '@/components/app/ConfirmAction';
import type { FormAction } from '@/hooks/useValidatedAction';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

beforeAll(() => {
  // jsdom no implementa <dialog>: se simula abrir y cerrar.
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open');
  };
});

function setup(action: FormAction) {
  render(
    <ConfirmAction
      action={action}
      values={{ user_id: 'u1' }}
      label="Eliminar"
      title="¿Eliminar este usuario?"
      description="Se elimina de forma definitiva."
      confirmLabel="Sí, eliminar"
      success="Usuario eliminado."
      danger
    />,
  );
}

describe('ConfirmAction', () => {
  it('cancelar no ejecuta la acción', async () => {
    const action = vi.fn<FormAction>(async () => ({ ok: true }));
    setup(action);
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(action).not.toHaveBeenCalled();
  });

  it('confirmar ejecuta la acción con sus datos y avisa el éxito', async () => {
    const action = vi.fn<FormAction>(async () => ({ ok: true }));
    setup(action);
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Sí, eliminar' }));
    await vi.waitFor(() => expect(toast.success).toHaveBeenCalledWith('Usuario eliminado.'));
    expect(action.mock.calls[0]?.[1].get('user_id')).toBe('u1');
  });

  it('si la central rechaza, avisa el motivo', async () => {
    const action = vi.fn<FormAction>(async () => ({ error: 'El usuario ya tiene actividad.' }));
    setup(action);
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Sí, eliminar' }));
    await vi.waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('El usuario ya tiene actividad.'),
    );
  });
});
