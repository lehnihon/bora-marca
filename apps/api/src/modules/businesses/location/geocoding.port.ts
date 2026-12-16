import type { LocationPrecision } from '@bora-marca/contracts';

import type { GeoPoint } from './geo.js';

export const GEOCODING = Symbol('GEOCODING');

export interface GeocodingQuery {
  readonly cityId: string;
  /** Bairro informado no endereço ou escolhido na lista. */
  readonly district: string;
}

export interface GeocodingResult {
  readonly point: GeoPoint;
  readonly precision: LocationPrecision;
  readonly source: 'geocoded_address' | 'neighborhood_centroid';
  readonly provider: string;
}

/** `null` quando não há correspondência: o fluxo cai para GPS ou pin manual, sem inventar coordenada. */
export interface GeocodingPort {
  geocode(query: GeocodingQuery): Promise<GeocodingResult | null>;
}
