'use client';

import { Input } from '@/components/ui/input/Input';
import { Select, type SelectOption } from '@/components/ui/input/Select';
import { Textarea } from '@/components/ui/input/Textarea';
import type { ContactFormField } from '@/features/contact/contact.schema';
import { useContactFormStore } from '@/store/contact-form.store';
import { CONTACT_FIELD_ID_PREFIX } from './useContactSubmit';

export interface ContactFormFieldsProps {
  readonly needOptions: readonly SelectOption[];
}

const fieldId = (field: ContactFormField) => `${CONTACT_FIELD_ID_PREFIX}-${field}`;

/** Campos del formulario, controlados por `contact-form.store`. */
export function ContactFormFields({ needOptions }: ContactFormFieldsProps) {
  const values = useContactFormStore((s) => s.values);
  const errors = useContactFormStore((s) => s.errors);
  const setField = useContactFormStore((s) => s.setField);

  const bind = (field: ContactFormField) => ({
    id: fieldId(field),
    name: field,
    value: values[field],
    error: errors[field],
    onChange: (event: { target: { value: string } }) => setField(field, event.target.value),
  });

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Input {...bind('name')} label="Nombre" autoComplete="name" required />
      <Input
        {...bind('email')}
        label="Correo electrónico"
        type="email"
        autoComplete="email"
        required
      />
      <Input {...bind('company')} label="Empresa" autoComplete="organization" optional />
      <Select
        {...bind('need')}
        label="Tipo de necesidad"
        options={needOptions}
        placeholder="Selecciona una opción"
        required
      />
      <div className="sm:col-span-2">
        <Textarea
          {...bind('message')}
          label="Mensaje"
          placeholder="Cuéntanos brevemente qué necesitas"
          required
        />
      </div>
    </div>
  );
}
