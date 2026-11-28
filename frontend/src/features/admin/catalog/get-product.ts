import 'server-only';
import { cache } from 'react';
import { central } from '@/lib/central/client';
import type { ProductDetail } from '@/lib/central/types';

/** Detalle del SaaS, una sola llamada por request aunque lo pidan el layout y la página. */
export const getProduct = cache((id: string) => central<ProductDetail>(`/admin/products/${id}`));
