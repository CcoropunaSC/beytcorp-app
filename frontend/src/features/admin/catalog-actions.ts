'use server';

import { redirect } from 'next/navigation';
import type { FormState } from '@/features/auth/actions';
import { central } from '@/lib/central/client';
import { parseTags } from '@/lib/tags';
import { flash } from '@/lib/central/flash';
import type { ProductDetail, RevealedSecret } from '@/lib/central/types';
import { fail, refreshCatalog, text } from './action-utils';

/** Acciones de catálogo, planes e integración (solo owner; la API lo exige). */

// --- Catálogo, planes e integración --------------------------------------------------------

export async function createProductAction(_: FormState, form: FormData): Promise<FormState> {
  let product: ProductDetail;
  try {
    product = await central<ProductDetail>('/admin/products', {
      method: 'POST',
      idempotencyKey: text(form, 'idempotency_key'),
      body: {
        code: text(form, 'code'),
        name: text(form, 'name'),
        tagline: text(form, 'tagline'),
        description: text(form, 'description'),
        tags: parseTags(String(form.get('tags') ?? '')),
        accent: text(form, 'accent'),
        app_url: text(form, 'app_url'),
        required_tax_id_type: text(form, 'required_tax_id_type'),
        sort_order: Number(text(form, 'sort_order') ?? 0),
        show_plans: form.get('show_plans') === 'on',
      },
    });
  } catch (error) {
    return fail(error);
  }
  refreshCatalog(undefined);
  await flash('SaaS creado. Agrega sus planes y su contenido.');
  redirect(`/admin/catalogo/${product.id}`);
}

export async function setProductStatusAction(_: FormState, form: FormData): Promise<FormState> {
  const id = text(form, 'product_id');
  try {
    await central(`/admin/products/${id}`, {
      method: 'PATCH',
      body: { status: text(form, 'status') },
    });
  } catch (error) {
    return fail(error);
  }
  refreshCatalog(id);
  return { ok: true };
}

const CYCLES = ['monthly', 'quarterly', 'semiannual', 'annual'];

export async function createPlanAction(_: FormState, form: FormData): Promise<FormState> {
  const productId = text(form, 'product_id');
  const prices = CYCLES.filter((cycle) => text(form, `price_${cycle}`)).map((cycle) => ({
    billing_cycle: cycle,
    price: text(form, `price_${cycle}`),
  }));
  try {
    await central('/admin/plans', {
      method: 'POST',
      idempotencyKey: text(form, 'idempotency_key'),
      body: {
        product_id: productId,
        code: text(form, 'code'),
        rank: Number(text(form, 'rank') ?? 0),
        name: text(form, 'name'),
        description: text(form, 'description'),
        currency: text(form, 'currency') ?? 'PEN',
        trial_days: Number(text(form, 'trial_days') ?? 0),
        is_featured: form.get('is_featured') === 'on',
        prices,
      },
    });
  } catch (error) {
    return fail(error);
  }
  refreshCatalog(productId);
  return { ok: true };
}

export async function togglePlanAction(_: FormState, form: FormData): Promise<FormState> {
  try {
    await central(`/admin/plans/${text(form, 'plan_id')}`, {
      method: 'PATCH',
      body: { is_active: text(form, 'is_active') === 'true' },
    });
  } catch (error) {
    return fail(error);
  }
  refreshCatalog(text(form, 'product_id'));
  return { ok: true };
}

export type SecretState = FormState & { secret?: string };

/** Genera la API key del SaaS (invalida la anterior): el valor se muestra una sola vez. */
export async function rotateCredentialAction(_: SecretState, form: FormData): Promise<SecretState> {
  const id = text(form, 'product_id');
  try {
    const revealed = await central<RevealedSecret>(`/admin/products/${id}/integration/api-key`, {
      method: 'POST',
    });
    refreshCatalog(id);
    return { ok: true, secret: revealed.value };
  } catch (error) {
    return fail(error);
  }
}
