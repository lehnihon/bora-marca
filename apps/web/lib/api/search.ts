import 'server-only';

import {
  type BusinessSummary,
  businessSummarySchema,
  type City,
  citySchema,
  type Neighborhood,
  neighborhoodSchema,
  PAGE_LIMIT_MAX,
  type ServiceCategory,
  serviceCategorySchema,
} from '@bora-marca/contracts';

import type { SearchParams } from '../../screens/search/search-params';
import type { Page } from './client';
import { ApiRequestError } from './errors';
import { serverClient } from './server';
import { loadViewerOrigin } from './viewer-origin';

export type SearchData =
  | { readonly status: 'unavailable' }
  | { readonly status: 'no_city' }
  | {
      /** `invalid_filter`: a URL pede cidade, categoria ou bairro que não existe. */
      readonly status: 'ok' | 'invalid_filter';
      readonly city: City;
      readonly cities: readonly City[];
      readonly categories: readonly ServiceCategory[];
      readonly neighborhoods: readonly Neighborhood[];
      readonly results: Page<BusinessSummary> | null;
    };

export async function loadSearch(params: SearchParams): Promise<SearchData> {
  try {
    const api = await serverClient();
    const all = `?limit=${String(PAGE_LIMIT_MAX)}`;
    const [{ items: cities }, { items: categories }] = await Promise.all([
      api.requestPage(`/cities${all}`, citySchema),
      api.requestPage(`/categories${all}`, serviceCategorySchema),
    ]);
    const requested = cities.find((city) => city.slug === params.city);
    const city = requested ?? cities[0];
    if (!city) return { status: 'no_city' };
    const { items: neighborhoods } = await api.requestPage(
      `/cities/${city.slug}/neighborhoods${all}`,
      neighborhoodSchema,
    );
    const base = { city, cities, categories, neighborhoods };
    if (params.city && !requested) return { ...base, status: 'invalid_filter', results: null };

    const query = new URLSearchParams();
    for (const key of ['q', 'category', 'neighborhood', 'offer', 'price', 'cursor'] as const) {
      const value = params[key];
      if (value) query.set(key, value);
    }
    const from = await loadViewerOrigin();
    if (from) query.set('from', from);
    try {
      const results = await api.requestPage(
        `/cities/${city.slug}/businesses?${query.toString()}`,
        businessSummarySchema,
      );
      return { ...base, status: 'ok', results };
    } catch (error) {
      if (error instanceof ApiRequestError && error.code === 'validation_failed') {
        return { ...base, status: 'invalid_filter', results: null };
      }
      throw error;
    }
  } catch {
    return { status: 'unavailable' };
  }
}
