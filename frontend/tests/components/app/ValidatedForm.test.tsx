import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { DigitsField, TextField } from '@/components/app/form-fields';
import { ValidatedForm } from '@/components/app/ValidatedForm';
import type { FormAction } from '@/hooks/useValidatedAction';
import { email, optionalPhone } from '@/lib/validation/fields';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const schema = z.object({ email: email(), phone: optionalPhone });

function renderForm(action = vi.fn<FormAction>(async () => ({ ok: true }))) {
  render(
    <ValidatedForm
      schema={schema}
      action={action}
      defaultValues={{ email: '', phone: '' }}
      hidden={{ customer_id: 'c1' }}
      submit="Guardar"
      success="Guardado."
    >
      <TextField name="email" label="Correo" />
      <DigitsField name="phone" label="Celular" maxLength={9} />
    </ValidatedForm>,
  );
  return action;
}

describe('ValidatedForm', () => {
  it('no envía y muestra mensajes amigables si hay errores', async () => {
    const action = renderForm();
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByText('Ingresa el correo.')).toBeInTheDocument();
    expect(screen.getByLabelText('Correo')).toHaveAttribute('aria-invalid', 'true');
    expect(action).not.toHaveBeenCalled();
  });

  it('el celular solo admite dígitos y valida al salir del campo', async () => {
    renderForm();
    const phone = screen.getByLabelText('Celular');
    await userEvent.type(phone, '8a7-6');
    expect(phone).toHaveValue('876');
    await userEvent.tab();
    expect(await screen.findByText('El celular empieza con 9.')).toBeInTheDocument();
  });

  it('con datos válidos envía el FormData con los campos ocultos', async () => {
    const action = renderForm();
    await userEvent.type(screen.getByLabelText('Correo'), 'ana@empresa.pe');
    await userEvent.type(screen.getByLabelText('Celular'), '987654321');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    await vi.waitFor(() => expect(toast.success).toHaveBeenCalledWith('Guardado.'));
    const data = action.mock.calls[0]?.[1];
    expect(data?.get('email')).toBe('ana@empresa.pe');
    expect(data?.get('phone')).toBe('987654321');
    expect(data?.get('customer_id')).toBe('c1');
    expect(data?.get('idempotency_key')).toBeTruthy();
  });
});

describe('ValidatedForm con rechazo de la central', () => {
  it('avisa el motivo en un toast y marca el campo que la central rechazó', async () => {
    const action = vi.fn<FormAction>(async () => ({
      error: 'Revisa los campos marcados.',
      fields: { email: 'Ya existe un usuario con ese correo.' },
    }));
    renderForm(action);
    await userEvent.type(screen.getByLabelText('Correo'), 'ana@empresa.pe');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    await vi.waitFor(() => expect(toast.error).toHaveBeenCalledWith('Revisa los campos marcados.'));
    expect(await screen.findByText('Ya existe un usuario con ese correo.')).toBeInTheDocument();
  });
});
