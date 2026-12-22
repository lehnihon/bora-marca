import {
  businessSummarySchema,
  citySchema,
  dayAvailabilityListSchema,
  favoriteListSchema,
  PAGE_LIMIT_MAX,
  serviceCategorySchema,
} from '@bora-marca/contracts';

import { api } from './client';

const all = `?limit=${String(PAGE_LIMIT_MAX)}`;

export const loadFavorites = () => api.request('/me/favorites', favoriteListSchema);

/** Cidade inicial e categorias; `null` sem cidade ativa. */
export async function loadDirectory() {
  const [{ items: cities }, { items: categories }] = await Promise.all([
    api.requestPage(`/cities${all}`, citySchema),
    api.requestPage(`/categories${all}`, serviceCategorySchema),
  ]);
  const city = cities[0];
  return city ? { city, categories } : null;
}

export async function loadBusinesses(citySlug: string) {
  const page = await api.requestPage(`/cities/${citySlug}/businesses${all}`, businessSummarySchema);
  return page.items;
}

export function loadDayAvailability(citySlug: string, category: string, date: string) {
  const query = `category=${encodeURIComponent(category)}&date=${encodeURIComponent(date)}`;
  return api.request(`/cities/${citySlug}/availability?${query}`, dayAvailabilityListSchema);
}
