import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { TextField } from '@/components/app/form-fields';
import { ModalForm } from '@/components/app/ModalForm';
import { ValidatedForm } from '@/components/app/ValidatedForm';
import type { FormAction } from '@/hooks/useValidatedAction';
import { requiredText } from '@/lib/validation/fields';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
});

const schema = z.object({ name: requiredText('el nombre', 50) });

function setup(action: FormAction) {
  render(
    <ModalForm label="Nueva feature" title="Nueva feature">
      <ValidatedForm schema={schema} action={action} defaultValues={{ name: '' }} submit="Guardar">
        <TextField name="name" label="Nombre" />
      </ValidatedForm>
    </ModalForm>,
  );
}

describe('ModalForm', () => {
  it('el formulario solo existe con el modal abierto', async () => {
    setup(vi.fn<FormAction>(async () => ({ ok: true })));
    expect(screen.queryByLabelText('Nombre')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Nueva feature' }));
    expect(screen.getByLabelText('Nombre')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByLabelText('Nombre')).not.toBeInTheDocument();
  });

  it('se cierra al guardar bien y vuelve a abrir limpio', async () => {
    setup(vi.fn<FormAction>(async () => ({ ok: true })));
    await userEvent.click(screen.getByRole('button', { name: 'Nueva feature' }));
    await userEvent.type(screen.getByLabelText('Nombre'), 'Usuarios');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    await vi.waitFor(() => expect(screen.queryByLabelText('Nombre')).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: 'Nueva feature' }));
    expect(screen.getByLabelText('Nombre')).toHaveValue('');
  });

  it('si la central rechaza, el modal sigue abierto con lo escrito', async () => {
    setup(vi.fn<FormAction>(async () => ({ error: 'Código repetido.' })));
    await userEvent.click(screen.getByRole('button', { name: 'Nueva feature' }));
    await userEvent.type(screen.getByLabelText('Nombre'), 'Usuarios');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.getByLabelText('Nombre')).toHaveValue('Usuarios');
  });
});

describe('ModalForm deshabilitado', () => {
  it('explica el motivo en un tooltip accesible y no abre el modal', async () => {
    render(
      <ModalForm
        label="Nuevo administrador"
        title="Nuevo"
        disabledReason="Máximo 2 administradores."
      >
        <p>formulario</p>
      </ModalForm>,
    );
    const button = screen.getByRole('button', { name: 'Nuevo administrador' });
    expect(button).toBeDisabled();
    const tooltip = screen.getByRole('tooltip', { hidden: true });
    expect(tooltip).toHaveTextContent('Máximo 2 administradores.');
    const wrapper = button.parentElement as HTMLElement;
    expect(wrapper).toHaveAttribute('tabindex', '0');
    expect(wrapper).toHaveAttribute('aria-describedby', tooltip.id);
    await userEvent.click(button);
    expect(screen.queryByText('formulario')).not.toBeInTheDocument();
  });
});
