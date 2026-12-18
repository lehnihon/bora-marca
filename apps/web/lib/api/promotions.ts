import 'server-only';

import {
  citySchema,
  PAGE_LIMIT_MAX,
  promotionSchema,
  publicPromotionSchema,
} from '@bora-marca/contracts';
import { z } from 'zod';

import { guarded } from './business';
import { serverClient } from './server';

/** Visitantes também chamam: a API não exige login para a vitrine. `citySlug` escolhe a cidade; sem ele, a primeira. */
export async function loadHomePromotions(citySlug?: string) {
  try {
    const api = await serverClient();
    const { items: cities } = await api.requestPage(
      `/cities?limit=${String(PAGE_LIMIT_MAX)}`,
      citySchema,
    );
    const city = cities.find((item) => item.slug === citySlug) ?? cities[0];
    if (!city) return { status: 'ok' as const, city: null, cities, promotions: [] };
    const promotions = await api.request(
      `/cities/${encodeURIComponent(city.slug)}/promotions`,
      z.array(publicPromotionSchema),
    );
    return { status: 'ok' as const, city, cities, promotions };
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
