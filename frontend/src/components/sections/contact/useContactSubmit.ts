'use client';

import type { FormEvent } from 'react';
import { buildMailtoLink } from '@/features/contact/contact-links';
import { openExternalUrl } from '@/features/contact/open-external-url';
import { getFirstErrorField, validateContactForm } from '@/features/contact/validate-contact';
import { useContactFormStore } from '@/store/contact-form.store';

/** Prefijo de ids de los campos, compartido con `ContactFormFields`. */
export const CONTACT_FIELD_ID_PREFIX = 'contacto';

/**
 * Orquesta el envío: valida, muestra errores o abre el `mailto:` prellenado.
 * @param email Correo de destino, inyectado desde la configuración.
 * @returns Manejador `onSubmit` del formulario.
 */
export function useContactSubmit(email: string) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { values, setErrors, setStatus } = useContactFormStore.getState();
    setStatus('preparing');

    const result = validateContactForm(values);
    if (!result.success) {
      setErrors(result.errors);
      setStatus('error');
      const field = getFirstErrorField(result.errors);
      if (field) document.getElementById(`${CONTACT_FIELD_ID_PREFIX}-${field}`)?.focus();
      return;
    }

    setErrors({});
    openExternalUrl(buildMailtoLink({ email }, result.data));
    setStatus('opened');
  };
}
