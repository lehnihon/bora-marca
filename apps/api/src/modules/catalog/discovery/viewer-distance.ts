import type { DistanceBucket } from '@bora-marca/contracts';

import { distanceBucket, type LocatedPoint } from '../../businesses/location/distance.js';
import { haversineDistanceM } from '../../businesses/location/geo.js';
import type { DiscoveryRepository } from './discovery.repository.js';

type Locations = Awaited<ReturnType<DiscoveryRepository['details']>>;

export function locatedPoints(details: Locations, businessId: string): LocatedPoint[] {
  return details.locations.flatMap((location) =>
    location.businessId === businessId && location.latitude !== null && location.longitude !== null
      ? [
          {
            point: { latitude: location.latitude, longitude: location.longitude },
            precision: location.locationPrecision,
          },
        ]
      : [],
  );
}

/** Faixa até o ponto mais próximo do negócio; ponto só de cidade não conta. */
export function distanceTo(
  origin: LocatedPoint | null,
  details: Locations,
  businessId: string,
): DistanceBucket | null {
  if (!origin) return null;
  const nearest = locatedPoints(details, businessId)
    .filter((target) => target.precision !== 'city')
    .sort(
      (a, b) =>
        haversineDistanceM(origin.point, a.point) - haversineDistanceM(origin.point, b.point),
    )[0];
  return distanceBucket(origin, nearest ?? null);
}
