import 'server-only';

import {
  type BusinessGallery,
  businessGallerySchema,
  type BusinessLogo,
  businessLogoSchema,
  citySchema,
  businessLocationSchema,
  neighborhoodSchema,
  type ManagedBusiness,
  type ManagedItem,
  managedItemSchema,
  managedBusinessSchema,
  type ManagedBusinessSummary,
  managedBusinessSummarySchema,
  PAGE_LIMIT_MAX,
  type ServiceCategory,
  serviceCategorySchema,
} from '@bora-marca/contracts';
import { cookies } from 'next/headers';

import { DEFAULT_BUSINESS_COOKIE, pickBusiness } from '../default-business';
import { ApiRequestError } from './errors';
import { serverClient } from './server';

const all = `?limit=${String(PAGE_LIMIT_MAX)}`;

/** `null`: API indisponível. */
export async function loadManagedBusinesses(): Promise<readonly ManagedBusinessSummary[] | null> {
  try {
    const api = await serverClient();
    return (await api.requestPage(`/me/businesses${all}`, managedBusinessSummarySchema)).items;
  } catch {
    return null;
  }
}

/** O negócio escolhido neste navegador, ou o primeiro da conta. */
export async function loadDefaultBusinessId(professional = true): Promise<string | undefined> {
  if (!professional) return undefined;
  const [businesses, jar] = await Promise.all([loadManagedBusinesses(), cookies()]);
  return pickBusiness(businesses ?? [], jar.get(DEFAULT_BUSINESS_COOKIE)?.value)?.id;
}

type BusinessEditData =
  | { readonly status: 'unavailable' | 'not_found' }
  | {
      readonly status: 'ok';
      readonly business: ManagedBusiness;
      readonly categories: readonly ServiceCategory[];
      readonly logo: BusinessLogo;
      readonly gallery: BusinessGallery;
    };

export async function loadBusinessEdit(businessId: string): Promise<BusinessEditData> {
  try {
    const api = await serverClient();
    const [business, { items: categories }, logo, gallery] = await Promise.all([
      api.request(
        `/businesses/${encodeURIComponent(businessId)}/management`,
        managedBusinessSchema,
      ),
      api.requestPage(`/categories${all}`, serviceCategorySchema),
      api.request(`/businesses/${encodeURIComponent(businessId)}/logo`, businessLogoSchema),
      api.request(`/businesses/${encodeURIComponent(businessId)}/gallery`, businessGallerySchema),
    ]);
    return { status: 'ok', business, categories, logo, gallery };
  } catch (error) {
    const missing =
      error instanceof ApiRequestError &&
      (error.code === 'not_found' || error.code === 'validation_failed');
    return { status: missing ? 'not_found' : 'unavailable' };
  }
}

type ServiceData<T> =
  { readonly status: 'unavailable' | 'not_found' } | ({ readonly status: 'ok' } & T);

export async function guarded<T>(load: () => Promise<T>): Promise<ServiceData<T>> {
  try {
    return { status: 'ok', ...(await load()) };
  } catch (error) {
    const missing =
      error instanceof ApiRequestError &&
      (error.code === 'not_found' || error.code === 'validation_failed');
    return { status: missing ? 'not_found' : 'unavailable' };
  }
}

const itemsPath = (businessId: string) => `/businesses/${encodeURIComponent(businessId)}/items`;

export function loadItems(businessId: string) {
  return guarded(async () => {
    const api = await serverClient();
    const { items } = await api.requestPage(`${itemsPath(businessId)}${all}`, managedItemSchema);
    return { items: items satisfies ManagedItem[] };
  });
}

/** `itemId` nulo: formulário de cadastro; ainda assim confere o acesso ao negócio. */
export function loadItemForm(businessId: string, itemId: string | null) {
  return guarded(async () => {
    const api = await serverClient();
    const [item, { items: categories }] = await Promise.all([
      itemId
        ? api.request(`${itemsPath(businessId)}/${encodeURIComponent(itemId)}`, managedItemSchema)
        : api.requestPage(`${itemsPath(businessId)}?limit=1`, managedItemSchema),
      api.requestPage(`/categories${all}`, serviceCategorySchema),
    ]);
    return { item: 'items' in item ? null : item, categories };
  });
}

export function loadBusinessLocation(businessId: string) {
  return guarded(async () => {
    const api = await serverClient();
    const location = await api.request(
      `/businesses/${encodeURIComponent(businessId)}/location`,
      businessLocationSchema,
    );
    const { items: neighborhoods } = await api.requestPage(
      `/cities/${location.citySlug}/neighborhoods${all}`,
      neighborhoodSchema,
    );
    return { location, neighborhoods };
  });
}

/** Cidade em que o produto abre, com o que o cadastro precisa; `null`: indisponível. */
export async function loadRegistrationDirectory() {
  try {
    const api = await serverClient();
    const [{ items: cities }, { items: categories }] = await Promise.all([
      api.requestPage(`/cities${all}`, citySchema),
      api.requestPage(`/categories${all}`, serviceCategorySchema),
    ]);
    const city = cities[0];
    if (!city) return null;
    const { items: neighborhoods } = await api.requestPage(
      `/cities/${city.slug}/neighborhoods${all}`,
      neighborhoodSchema,
    );
    return { city, categories, neighborhoods };
  } catch {
    return null;
  }
}
