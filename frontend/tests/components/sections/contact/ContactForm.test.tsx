import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContactForm } from '@/components/sections/contact/ContactForm';
import { NEED_OPTIONS } from '@/features/contact/contact.schema';
import { openExternalUrl } from '@/features/contact/open-external-url';
import { initialContactFormState, useContactFormStore } from '@/store/contact-form.store';

vi.mock('@/features/contact/open-external-url', () => ({ openExternalUrl: vi.fn() }));

function renderForm() {
  return render(
    <>
      <h3 id="form-title">Escríbenos</h3>
      <ContactForm email="contacto@ejemplo.com" needOptions={NEED_OPTIONS} titleId="form-title" />
    </>,
  );
}

describe('ContactForm', () => {
  beforeEach(() => {
    useContactFormStore.setState(initialContactFormState);
    vi.mocked(openExternalUrl).mockClear();
  });

  it('muestra errores asociados a cada campo y no abre el correo', async () => {
    renderForm();
    await userEvent.click(screen.getByRole('button', { name: /enviar mensaje/i }));

    expect(screen.getByLabelText('Nombre')).toHaveAccessibleDescription(/nombre/i);
    expect(screen.getByLabelText('Correo electrónico')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Tipo de necesidad')).toHaveAccessibleDescription(/necesidad/i);
    expect(screen.getByRole('status')).toHaveTextContent(/revisa los campos/i);
    expect(screen.getByLabelText('Nombre')).toHaveFocus();
    expect(openExternalUrl).not.toHaveBeenCalled();
  });

  it('se precarga al llegar desde «Lo quiero» y quita el parámetro de la URL', () => {
    const message = 'Hola, me interesa el plan Pro de Ferrexie con pago anual.';
    window.history.replaceState(null, '', `/?interes=${encodeURIComponent(message)}#contacto`);
    renderForm();
    expect(screen.getByLabelText(/Mensaje/)).toHaveValue(message);
    expect(screen.getByLabelText('Tipo de necesidad')).toHaveValue('saas');
    expect(window.location.search).toBe('');
    expect(window.location.hash).toBe('#contacto');
    window.history.replaceState(null, '', '/');
  });

  it('limpia el error de un campo al editarlo', async () => {
    renderForm();
    await userEvent.click(screen.getByRole('button', { name: /enviar mensaje/i }));
    await userEvent.type(screen.getByLabelText('Nombre'), 'Ana');
    expect(screen.getByLabelText('Nombre')).not.toHaveAttribute('aria-invalid');
  });

  it('con datos válidos abre un mailto prellenado y anuncia el estado', async () => {
    renderForm();
    await userEvent.type(screen.getByLabelText('Nombre'), 'Ana Pérez');
    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'ana@empresa.pe');
    await userEvent.selectOptions(screen.getByLabelText('Tipo de necesidad'), 'automatizacion');
    await userEvent.type(screen.getByLabelText('Mensaje'), 'Queremos automatizar la facturación.');
    await userEvent.click(screen.getByRole('button', { name: /enviar mensaje/i }));

    expect(openExternalUrl).toHaveBeenCalledOnce();
    const url = vi.mocked(openExternalUrl).mock.calls[0]?.[0] ?? '';
    expect(url).toMatch(/^mailto:contacto@ejemplo\.com\?subject=/);
    expect(decodeURIComponent(url)).toContain('Necesidad: Automatización');
    expect(screen.getByRole('status')).toHaveTextContent(/abrimos tu cliente de correo/i);
    expect(useContactFormStore.getState().status).toBe('opened');
  });
});
