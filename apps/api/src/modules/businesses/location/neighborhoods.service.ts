import { Inject, Injectable } from '@nestjs/common';
import type {
  City,
  NearestNeighborhood,
  NearestNeighborhoodRequest,
  Neighborhood,
} from '@bora-marca/contracts';

import { decodeCursor } from '../../../common/cursor.js';
import { type PageResult, toPage } from '../../../common/page.js';
import { nearestNeighborhood } from './nearest-neighborhood.js';
import { cityNotFound, invalidCursor } from './neighborhoods.errors.js';
import { type NeighborhoodRow, NeighborhoodsRepository } from './neighborhoods.repository.js';

const publicNeighborhood = (row: NeighborhoodRow): Neighborhood => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  precision: row.precision,
  center: { latitude: row.centroidLatitude, longitude: row.centroidLongitude },
});

@Injectable()
export class NeighborhoodsService {
  constructor(@Inject(NeighborhoodsRepository) private readonly repo: NeighborhoodsRepository) {}

  async listCities(limit: number, cursor: string | undefined): Promise<PageResult<City>> {
    const after = cursor ? decodeCursor(cursor) : null;
    if (cursor && !after) throw invalidCursor();
    const rows = await this.repo.pageActiveCities(limit, after);
    return toPage(rows, limit, (row) => ({ at: row.createdAt, id: row.id })).map(
      ({ id, name, slug, timezone }) => ({ id, name, slug, timezone }),
    );
  }

  async list(
    citySlug: string,
    limit: number,
    cursor: string | undefined,
  ): Promise<PageResult<Neighborhood>> {
    const after = cursor ? decodeCursor(cursor) : null;
    if (cursor && !after) throw invalidCursor();
    const cityId = await this.repo.findActiveCityId(citySlug);
    if (!cityId) throw cityNotFound();
    const rows = await this.repo.pageActive(cityId, limit, after);
    return toPage(rows, limit, (row) => ({ at: row.createdAt, id: row.id })).map(
      publicNeighborhood,
    );
  }

  /**
   * Bairro da posição do aparelho. A posição vive só nesta chamada: não é gravada, auditada nem devolvida.
   */
  async nearest(
    citySlug: string,
    position: NearestNeighborhoodRequest,
  ): Promise<NearestNeighborhood> {
    const cityId = await this.repo.findActiveCityId(citySlug);
    if (!cityId) throw cityNotFound();
    const rows = await this.repo.listActive(cityId);
    const found = nearestNeighborhood(
      position,
      rows.map((row) => ({
        item: row,
        point: { latitude: row.centroidLatitude, longitude: row.centroidLongitude },
      })),
    );
    return { neighborhood: found ? publicNeighborhood(found) : null };
  }
}
