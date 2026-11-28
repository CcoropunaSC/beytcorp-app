'use server';

import { redirect } from 'next/navigation';
import type { FormState } from '@/features/auth/actions';
import { central } from '@/lib/central/client';
import { parseTags } from '@/lib/tags';
import { flash } from '@/lib/central/flash';
import { CentralError } from '@/lib/central/errors';
import { fail, refreshCatalog, text } from './action-utils';

/** Edición del catálogo desde la consola: datos del SaaS, contenido y planes. */

/** Texto que se puede vaciar: en un PATCH, `null` borra el valor guardado. */
function clearable(form: FormData, name: string): string | null {
  return text(form, name) ?? null;
}

export async function updateProductAction(_: FormState, form: FormData): Promise<FormState> {
  const id = text(form, 'product_id');
  try {
    await central(`/admin/products/${id}`, {
      method: 'PATCH',
      body: {
        name: text(form, 'name'),
        tagline: clearable(form, 'tagline'),
        description: clearable(form, 'description'),
        tags: parseTags(String(form.get('tags') ?? '')),
        accent: text(form, 'accent'),
        app_url: clearable(form, 'app_url'),
        required_tax_id_type: clearable(form, 'required_tax_id_type'),
        sort_order: Number(text(form, 'sort_order') ?? 0),
        show_plans: form.get('show_plans') === 'on',
      },
    });
  } catch (error) {
    return fail(error);
  }
  refreshCatalog(id);
  return { ok: true };
}

export async function deleteProductAction(_: FormState, form: FormData): Promise<FormState> {
  const id = text(form, 'product_id');
  try {
    await central(`/admin/products/${id}`, { method: 'DELETE' });
  } catch (error) {
    return fail(error);
  }
  refreshCatalog(undefined);
  await flash('SaaS eliminado.');
  redirect('/admin/catalogo');
}

/** Guarda los módulos destacados y las capturas (JSON armado por el editor de contenido). */
export async function saveContentAction(_: FormState, form: FormData): Promise<FormState> {
  const id = text(form, 'product_id');
  try {
    await central(`/admin/products/${id}/content`, {
      method: 'PUT',
      body: JSON.parse(String(form.get('content') ?? '{}')),
    });
  } catch (error) {
    return fail(error);
  }
  refreshCatalog(id);
  return { ok: true };
}

export type UploadResult = { url?: string; error?: string };

/** Sube una captura a la central; devuelve su URL para agregarla al contenido. */
export async function uploadImageAction(form: FormData): Promise<UploadResult> {
  const id = text(form, 'product_id');
  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) return { error: 'Elige una imagen.' };
  const body = new FormData();
  body.append('file', file, file.name);
  try {
    const uploaded = await central<{ url: string }>(`/admin/products/${id}/images`, {
      method: 'POST',
      body,
    });
    return { url: uploaded.url };
  } catch (error) {
    if (error instanceof CentralError) return { error: error.detail };
    throw error;
  }
}

export async function updatePlanAction(_: FormState, form: FormData): Promise<FormState> {
  const productId = text(form, 'product_id');
  try {
    await central(`/admin/plans/${text(form, 'plan_id')}`, {
      method: 'PATCH',
      body: {
        name: text(form, 'name'),
        description: clearable(form, 'description'),
        is_public: form.get('is_public') === 'on',
        is_featured: form.get('is_featured') === 'on',
      },
    });
  } catch (error) {
    return fail(error);
  }
  refreshCatalog(productId);
  return { ok: true };
}

/** Precios de los ciclos que el plan ya vende (política §9). La central valida el orden. */
export async function updatePlanPricesAction(_: FormState, form: FormData): Promise<FormState> {
  const productId = text(form, 'product_id');
  const prices = [...form.entries()]
    .filter(([name]) => name.startsWith('price_'))
    .map(([name, value]) => ({ billing_cycle: name.slice(6), price: String(value).trim() }));
  try {
    await central(`/admin/plans/${text(form, 'plan_id')}/prices`, {
      method: 'PUT',
      body: { prices },
    });
  } catch (error) {
    return fail(error);
  }
  refreshCatalog(productId);
  return { ok: true };
}

export async function deletePlanAction(_: FormState, form: FormData): Promise<FormState> {
  const productId = text(form, 'product_id');
  try {
    await central(`/admin/plans/${text(form, 'plan_id')}`, { method: 'DELETE' });
  } catch (error) {
    return fail(error);
  }
  refreshCatalog(productId);
  return { ok: true };
}
