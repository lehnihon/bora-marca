import 'server-only';

import {
  businessSummarySchema,
  dayAvailabilityListSchema,
  favoriteListSchema,
  pointsSummarySchema,
  PAGE_LIMIT_MAX,
} from '@bora-marca/contracts';

import { originQuery } from '../viewer-origin';
import { serverClient } from './server';
import { loadViewerOrigin } from './viewer-origin';

/** Favoritos são um atalho: se falharem, a tela segue sem eles. */
export async function loadLevel() {
  try {
    const summary = await (await serverClient()).request('/me/points', pointsSummarySchema);
    return summary.level.name;
  } catch {
    return null;
  }
}

export async function loadFavorites() {
  try {
    const path = `/me/favorites${originQuery(await loadViewerOrigin())}`;
    return await (await serverClient()).request(path, favoriteListSchema);
  } catch {
    return [];
  }
}

export async function loadProfessionals(citySlug: string, name?: string) {
  const query = new URLSearchParams({
    limit: String(PAGE_LIMIT_MAX),
    ...(name && name.trim().length >= 2 ? { name: name.trim() } : {}),
  });
  try {
    const api = await serverClient();
    const { items } = await api.requestPage(
      `/cities/${citySlug}/businesses?${query.toString()}`,
      businessSummarySchema,
    );
    return items.filter((item) => item.bookable);
  } catch {
    return null;
  }
}

export async function loadDayAvailability(citySlug: string, category: string, date: string) {
  const query = new URLSearchParams({ category, date });
  try {
    const api = await serverClient();
    return await api.request(
      `/cities/${citySlug}/availability?${query.toString()}`,
      dayAvailabilityListSchema,
    );
  } catch {
    return null;
  }
}
