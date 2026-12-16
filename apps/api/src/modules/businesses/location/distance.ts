import type { DistanceBucket, LocationPrecision } from '@bora-marca/contracts';

import { type GeoPoint, haversineDistanceM } from './geo.js';

export interface LocatedPoint {
  readonly point: GeoPoint;
  readonly precision: LocationPrecision;
}

const BUCKETS: readonly (readonly [limitM: number, bucket: DistanceBucket])[] = [
  [1_000, 'under_1km'],
  [2_000, '1_to_2km'],
  [5_000, '2_to_5km'],
  [10_000, '5_to_10km'],
  [20_000, '10_to_20km'],
];

/**
 * Faixa de distância exibível. `null` quando falta um dos lados ou a precisão é só de cidade: ausência de dado nunca
 * vira distância zero.
 */
export function distanceBucket(
  from: LocatedPoint | null,
  to: LocatedPoint | null,
): DistanceBucket | null {
  if (!from || !to || from.precision === 'city' || to.precision === 'city') return null;
  const meters = haversineDistanceM(from.point, to.point);
  return BUCKETS.find(([limit]) => meters < limit)?.[1] ?? 'over_20km';
}
