'use client';

import { useEffect, useRef } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { DigitsField, SelectField, TextField } from './form-fields';
import { TAX_ID_INPUT, type TaxIdType } from '@/lib/validation/peru';

const TAX_TYPES = [
  { value: 'ruc', label: 'RUC' },
  { value: 'dni', label: 'DNI' },
  { value: 'foreign_id', label: 'Carné de extranjería / pasaporte' },
];

/** Tipo y número de documento: el número se adapta al tipo (solo dígitos y largo exacto). */
export function TaxIdField() {
  const { trigger, getFieldState } = useFormContext();
  const type = (useWatch({ name: 'tax_id_type' }) ?? 'ruc') as TaxIdType;
  const input = TAX_ID_INPUT[type];
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (getFieldState('tax_id').isTouched) void trigger('tax_id');
  }, [type, trigger, getFieldState]);
  const Field = input.digits ? DigitsField : TextField;
  return (
    <>
      <SelectField name="tax_id_type" label="Tipo de documento" options={TAX_TYPES} />
      <Field
        key={type}
        name="tax_id"
        label={`Número de ${type === 'foreign_id' ? 'documento' : type.toUpperCase()}`}
        maxLength={input.maxLength}
        placeholder={input.hint}
      />
    </>
  );
}
