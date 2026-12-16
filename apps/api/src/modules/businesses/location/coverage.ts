import type { LocatedPoint } from './distance.js';
import { type GeoPoint, haversineDistanceM } from './geo.js';

export type ServiceArea =
  | { readonly kind: 'radius'; readonly center: GeoPoint; readonly radiusM: number }
  | { readonly kind: 'municipality'; readonly cityId: string };

export interface CoverageTarget {
  readonly cityId: string;
  readonly location: LocatedPoint | null;
}

/** `uncertain` pede confirmação do endereço após o aceite (BR-LOCATION-001). */
export type Coverage = 'covered' | 'uncertain' | 'not_covered';

export function evaluateCoverage(areas: readonly ServiceArea[], target: CoverageTarget): Coverage {
  let uncertain = false;
  for (const area of areas) {
    if (area.kind === 'municipality') {
      if (area.cityId === target.cityId) return 'covered';
    } else if (!target.location || target.location.precision === 'city') {
      uncertain = true;
    } else if (haversineDistanceM(area.center, target.location.point) <= area.radiusM) {
      return 'covered';
    }
  }
  return uncertain ? 'uncertain' : 'not_covered';
}
