import { Inject, Injectable } from '@nestjs/common';
import type { City, Neighborhood } from '@bora-marca/contracts';

import { decodeCursor } from '../../../common/cursor.js';
import { type PageResult, toPage } from '../../../common/page.js';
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
      ({ id, name, slug }) => ({ id, name, slug }),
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
}
