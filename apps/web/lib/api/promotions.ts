import 'server-only';

import {
  citySchema,
  neighborhoodSchema,
  PAGE_LIMIT_MAX,
  promotionSchema,
  publicPromotionSchema,
} from '@bora-marca/contracts';
import { z } from 'zod';

import { guarded } from './business';
import { serverClient } from './server';

/** Visitantes também chamam: a API não exige login para a vitrine. `citySlug` escolhe a cidade; sem ele, a primeira. */
export async function loadHomePromotions(citySlug?: string, neighborhoodSlug?: string) {
  try {
    const api = await serverClient();
    const { items: cities } = await api.requestPage(
      `/cities?limit=${String(PAGE_LIMIT_MAX)}`,
      citySchema,
    );
    const city = cities.find((item) => item.slug === citySlug) ?? cities[0];
    if (!city) {
      const empty = { neighborhoods: [], neighborhood: null, promotions: [] };
      return { status: 'ok' as const, city: null, cities, ...empty };
    }
    const base = `/cities/${encodeURIComponent(city.slug)}`;
    const { items: neighborhoods } = await api.requestPage(
      `${base}/neighborhoods?limit=${String(PAGE_LIMIT_MAX)}`,
      neighborhoodSchema,
    );
    // Bairro de outra cidade (link antigo) é ignorado.
    const neighborhood = neighborhoods.find((item) => item.slug === neighborhoodSlug) ?? null;
    const promotions = await api.request(
      `${base}/promotions${neighborhood ? `?neighborhood=${encodeURIComponent(neighborhood.slug)}` : ''}`,
      z.array(publicPromotionSchema),
    );
    return { status: 'ok' as const, city, cities, neighborhoods, neighborhood, promotions };
  } catch {
    return { status: 'unavailable' as const };
  }
}

export const loadPromotion = (promotionId: string) =>
  guarded(async () => {
    const api = await serverClient();
    const path = `/promotions/${encodeURIComponent(promotionId)}`;
    return { promotion: await api.request(path, publicPromotionSchema) };
  });

export const loadBusinessPromotions = (businessId: string) =>
  guarded(async () => {
    const api = await serverClient();
    const path = `/businesses/${encodeURIComponent(businessId)}/promotions`;
    return { promotions: await api.request(path, z.array(promotionSchema)) };
  });
