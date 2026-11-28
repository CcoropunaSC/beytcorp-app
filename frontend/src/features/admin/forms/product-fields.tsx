'use client';

import { CheckboxField, SelectField, TextareaField, TextField } from '@/components/app/form-fields';
import { formatTags } from '@/lib/tags';
import type { ProductResponse } from '@/lib/central/types';

const ACCENTS = [
  { value: 'primary', label: 'Azul' },
  { value: 'cyan', label: 'Cian' },
  { value: 'emerald', label: 'Esmeralda' },
  { value: 'amber', label: 'Ámbar' },
  { value: 'violet', label: 'Violeta' },
];

/** Valores iniciales del formulario del SaaS (vacíos al crear). */
export function productDefaults(product?: ProductResponse) {
  return {
    name: product?.name ?? '',
    tagline: product?.tagline ?? '',
    tags: formatTags(product?.tags ?? []),
    description: product?.description ?? '',
    accent: product?.accent ?? 'primary',
    app_url: product?.app_url ?? '',
    required_tax_id_type: product?.required_tax_id_type ?? '',
    sort_order: String(product?.sort_order ?? 0),
    show_plans: product?.show_plans ?? true,
  };
}

/** Código (solo al crear: no cambia después), nombre y textos que muestra la landing. */
export function ProductTextFields({ withCode = false }: { withCode?: boolean }) {
  return (
    <>
      {withCode ? (
        <TextField
          name="code"
          label="Código (estable, en minúsculas)"
          placeholder="mi-saas"
          maxLength={40}
          autoComplete="off"
        />
      ) : null}
      <TextField name="name" label="Nombre" maxLength={100} />
      <TextField name="tagline" label="Frase corta" optional maxLength={200} />
      <TextField
        name="tags"
        label="Tags (separados por coma)"
        optional
        maxLength={300}
        placeholder="Ferreterías, Retail, Abarrotes"
      />
      <div className="sm:col-span-2">
        <TextareaField name="description" label="Descripción" optional maxLength={2000} />
      </div>
    </>
  );
}

/** Color, enlace a la aplicación, documento exigido, orden y planes en la web. */
export function ProductSettingsFields() {
  return (
    <>
      <SelectField name="accent" label="Color" options={ACCENTS} />
      <TextField
        name="app_url"
        type="url"
        label="URL de la aplicación"
        optional
        placeholder="https://app.empresa.com"
      />
      <SelectField
        name="required_tax_id_type"
        label="Documento exigido a los clientes"
        placeholder="Ninguno"
        options={[{ value: 'ruc', label: 'RUC' }]}
      />
      <TextField
        name="sort_order"
        type="number"
        label="Orden en la web (menor primero)"
        min={0}
        max={999}
      />
      <div className="sm:col-span-2">
        <CheckboxField
          name="show_plans"
          label="Mostrar planes y precios en la web (si no, invita a cotizar)"
        />
      </div>
    </>
  );
}
