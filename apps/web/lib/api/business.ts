import 'server-only';

import {
  type BusinessGallery,
  businessGallerySchema,
  type BusinessLogo,
  businessLogoSchema,
  businessLocationSchema,
  neighborhoodSchema,
  type ManagedBusiness,
  type ManagedProduct,
  managedProductSchema,
  type ManagedService,
  managedServiceSchema,
  managedBusinessSchema,
  type ManagedBusinessSummary,
  managedBusinessSummarySchema,
  PAGE_LIMIT_MAX,
  type ServiceCategory,
  serviceCategorySchema,
} from '@bora-marca/contracts';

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

export type BusinessEditData =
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

export type ServiceData<T> =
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

const servicesPath = (businessId: string) =>
  `/businesses/${encodeURIComponent(businessId)}/services`;

export function loadServices(businessId: string) {
  return guarded(async () => {
    const api = await serverClient();
    const { items } = await api.requestPage(
      `${servicesPath(businessId)}${all}`,
      managedServiceSchema,
    );
    return { services: items satisfies ManagedService[] };
  });
}

/** `serviceId` nulo: formulário de cadastro; ainda assim confere o acesso ao negócio. */
export function loadServiceForm(businessId: string, serviceId: string | null) {
  return guarded(async () => {
    const api = await serverClient();
    const [service, { items: categories }] = await Promise.all([
      serviceId
        ? api.request(
            `${servicesPath(businessId)}/${encodeURIComponent(serviceId)}`,
            managedServiceSchema,
          )
        : api.requestPage(`${servicesPath(businessId)}?limit=1`, managedServiceSchema),
      api.requestPage(`/categories${all}`, serviceCategorySchema),
    ]);
    return { service: 'items' in service ? null : service, categories };
  });
}

const productsPath = (businessId: string) =>
  `/businesses/${encodeURIComponent(businessId)}/products`;

export function loadProducts(businessId: string) {
  return guarded(async () => {
    const api = await serverClient();
    const { items } = await api.requestPage(
      `${productsPath(businessId)}${all}`,
      managedProductSchema,
    );
    return { products: items satisfies ManagedProduct[] };
  });
}

/** `productId` nulo: formulário de cadastro; ainda assim confere o acesso ao negócio. */
export function loadProductForm(businessId: string, productId: string | null) {
  return guarded(async () => {
    const api = await serverClient();
    const [product, { items: categories }] = await Promise.all([
      productId
        ? api.request(
            `${productsPath(businessId)}/${encodeURIComponent(productId)}`,
            managedProductSchema,
          )
        : api.requestPage(`${productsPath(businessId)}?limit=1`, managedProductSchema),
      api.requestPage(`/categories${all}&kind=product`, serviceCategorySchema),
    ]);
    return { product: 'items' in product ? null : product, categories };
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
