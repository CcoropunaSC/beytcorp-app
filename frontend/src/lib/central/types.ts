/**
 * Tipos de la API de la central, generados desde su OpenAPI (`npm run api:types`). Un cambio
 * incompatible en la API rompe la compilación de la web, no producción.
 */
import type { components } from './schema';

type Schemas = components['schemas'];

export type AuthUser = Schemas['AuthUser'];
export type MeResponse = Schemas['MeResponse'];
export type TokenResponse = Schemas['TokenResponse'];
export type UserRole = Schemas['UserRole'];
export type UserResponse = Schemas['UserResponse'];

export type PublicProduct = Schemas['PublicProduct'];
export type PublicPlan = Schemas['PublicPlan'];

export type CustomerResponse = Schemas['CustomerResponse'];
export type CustomerDetail = Schemas['CustomerDetail'];
export type CustomerListItem = Schemas['CustomerListItem'];

export type ProductResponse = Schemas['ProductResponse'];
export type ProductDetail = Schemas['ProductDetail'];
export type PlanResponse = Schemas['PlanResponse'];
export type CredentialsStatus = Schemas['CredentialsStatus'];
export type RevealedSecret = Schemas['RevealedSecret'];

export type TenancyResponse = Schemas['TenancyResponse'];
export type TenancyListItem = Schemas['TenancyListItem'];
export type SubscriptionResponse = Schemas['SubscriptionResponse'];
export type ChangePreview = Schemas['ChangePreview'];
export type PaymentListItem = Schemas['PaymentListItem'];
export type PaymentMethod = Schemas['PaymentMethod'];
export type BillingCycle = Schemas['BillingCycle'];
export type SubscriptionState = Schemas['SubscriptionState'];
export type Dashboard = Schemas['Dashboard'];

export type Page<T> = { items: T[]; total: number; page: number; page_size: number };
