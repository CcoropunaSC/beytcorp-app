'use client';

import PaperAirplaneIcon from '@heroicons/react/24/solid/PaperAirplaneIcon';
import { Button } from '@/components/ui/button/Button';
import type { SelectOption } from '@/components/ui/input/Select';
import { useInterestPrefill } from '@/features/contact/useInterestPrefill';
import { useContactFormStore } from '@/store/contact-form.store';
import { ContactFormFields } from './ContactFormFields';
import { ContactFormStatus } from './ContactFormStatus';
import { useContactSubmit } from './useContactSubmit';

export interface ContactFormProps {
  /** Correo de destino del `mailto:`. */
  readonly email: string;
  readonly needOptions: readonly SelectOption[];
  readonly titleId: string;
}

/** Formulario de contacto sin backend: valida en cliente y abre el correo del visitante. Se
 * precarga al llegar desde «Lo quiero» de un plan. */
export function ContactForm({ email, needOptions, titleId }: ContactFormProps) {
  const handleSubmit = useContactSubmit(email);
  const status = useContactFormStore((s) => s.status);
  const reset = useContactFormStore((s) => s.reset);
  useInterestPrefill();

  return (
    <form
      noValidate
      aria-labelledby={titleId}
      onSubmit={handleSubmit}
      className="flex flex-col gap-6"
    >
      <ContactFormFields needOptions={needOptions} />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Button type="submit" size="lg" disabled={status === 'preparing'}>
          Enviar mensaje
          <PaperAirplaneIcon aria-hidden="true" className="size-5" />
        </Button>
        {status === 'opened' ? (
          <Button variant="ghost" onClick={reset}>
            Limpiar formulario
          </Button>
        ) : null}
      </div>
      <ContactFormStatus email={email} />
    </form>
  );
}
