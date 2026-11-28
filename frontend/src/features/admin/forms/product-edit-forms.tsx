'use client';

import { ValidatedForm } from '@/components/app/ValidatedForm';
import type { ProductResponse } from '@/lib/central/types';
import { deleteProductAction, updateProductAction } from '../catalog-edit-actions';
import { productEditSchema } from '../schemas/catalog';
import { ConfirmForm } from './confirm';
import { productDefaults, ProductSettingsFields, ProductTextFields } from './product-fields';

/** Datos del SaaS que muestra la landing. El código no cambia (lo usan los SaaS y las URLs). */
export function EditProductForm({ product }: { product: ProductResponse }) {
  return (
    <ValidatedForm
      schema={productEditSchema}
      action={updateProductAction}
      defaultValues={productDefaults(product)}
      hidden={{ product_id: product.id }}
      success="Cambios guardados."
      submit="Guardar cambios"
      pendingText="Guardando…"
      className="grid gap-4 sm:grid-cols-2"
    >
      <ProductTextFields />
      <ProductSettingsFields />
    </ValidatedForm>
  );
}

/** Solo un SaaS sin planes se elimina; con planes se retira del catálogo. */
export function DeleteProductForm({ productId }: { productId: string }) {
  return (
    <ConfirmForm
      action={deleteProductAction}
      hidden={{ product_id: productId }}
      submit="Eliminar SaaS"
      success="SaaS eliminado."
      confirm="Entiendo que se elimina con su contenido. Si ya tiene planes, retíralo."
    />
  );
}
