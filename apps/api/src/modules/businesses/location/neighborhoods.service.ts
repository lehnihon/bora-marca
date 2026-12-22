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
import { NeighborhoodsRepository } from './neighborhoods.repository.js';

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
      ({ id, name, slug, precision }) => ({ id, name, slug, precision }),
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
    return {
      neighborhood: found
        ? { id: found.id, name: found.name, slug: found.slug, precision: found.precision }
        : null,
    };
  }
}
