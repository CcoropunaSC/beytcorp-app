'use client';

import { useEffect } from 'react';
import { INTEREST_PARAM } from '@/features/catalog/plan-compare';
import { useContactFormStore } from '@/store/contact-form.store';

const MAX_MESSAGE = 1000;

/**
 * Precarga el formulario cuando se llega desde «Lo quiero» (`/?interes=…#contacto`): el mensaje
 * con el plan elegido y la necesidad «Solución SaaS». Después quita el parámetro de la URL (el
 * ancla se conserva) para que recargar no vuelva a escribir sobre lo que editó el visitante.
 */
export function useInterestPrefill(): void {
  const setField = useContactFormStore((s) => s.setField);
  useEffect(() => {
    const url = new URL(window.location.href);
    const message = url.searchParams.get(INTEREST_PARAM)?.trim();
    if (!message) return;
    setField('need', 'saas');
    setField('message', message.slice(0, MAX_MESSAGE));
    url.searchParams.delete(INTEREST_PARAM);
    window.history.replaceState(window.history.state, '', url.toString());
  }, [setField]);
}
