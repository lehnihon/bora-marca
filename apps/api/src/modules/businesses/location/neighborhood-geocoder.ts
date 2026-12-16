import { Inject, Injectable } from '@nestjs/common';

import type { GeocodingPort, GeocodingQuery, GeocodingResult } from './geocoding.port.js';
import { NeighborhoodsRepository } from './neighborhoods.repository.js';
import { slugify } from './slugify.js';

/** Adapter local: só conhece os centroides da base de bairros, sem chamada externa nem cache. */
@Injectable()
export class NeighborhoodGeocoder implements GeocodingPort {
  constructor(
    @Inject(NeighborhoodsRepository) private readonly neighborhoods: NeighborhoodsRepository,
  ) {}

  async geocode({ cityId, district }: GeocodingQuery): Promise<GeocodingResult | null> {
    const row = await this.neighborhoods.findActive(cityId, slugify(district));
    if (!row) return null;
    return {
      point: { latitude: row.centroidLatitude, longitude: row.centroidLongitude },
      precision: row.precision,
      source: 'neighborhood_centroid',
      provider: 'local',
    };
  }
}
