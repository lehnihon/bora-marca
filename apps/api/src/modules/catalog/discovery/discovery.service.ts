import { Inject, Injectable } from '@nestjs/common';
import type { BusinessSearchQuery, BusinessSummary, ServiceCategory } from '@bora-marca/contracts';

import { decodeCursor } from '../../../common/cursor.js';
import { PageResult, toPage } from '../../../common/page.js';
import { evaluateCoverage, type ServiceArea } from '../../businesses/location/coverage.js';
import { distanceBucket, type LocatedPoint } from '../../businesses/location/distance.js';
import { haversineDistanceM } from '../../businesses/location/geo.js';
import { cityNotFound, invalidCursor } from '../../businesses/location/neighborhoods.errors.js';
import { NeighborhoodsRepository } from '../../businesses/location/neighborhoods.repository.js';
import { unknownCategory, unknownNeighborhood } from './discovery.errors.js';
import { type BusinessRow, DiscoveryRepository } from './discovery.repository.js';
import { decodeRankCursor, encodeRankCursor } from './rank-cursor.js';
import { byRank, organicScore, proximityScore } from './ranking.js';

type Details = Awaited<ReturnType<DiscoveryRepository['details']>>;

interface Candidate {
  readonly id: string;
  readonly score: number;
  readonly summary: BusinessSummary;
}

/**
 * Descoberta por cidade: filtros obrigatórios e depois o ranking. Ordena em memória, o que basta para o volume do
 * piloto; paginar no banco é trabalho para quando a medição pedir.
 */
@Injectable()
export class DiscoveryService {
  constructor(
    @Inject(DiscoveryRepository) private readonly repo: DiscoveryRepository,
    @Inject(NeighborhoodsRepository) private readonly neighborhoods: NeighborhoodsRepository,
  ) {}

  async listCategories(
    kind: 'service' | 'product',
    limit: number,
    cursor: string | undefined,
  ): Promise<PageResult<ServiceCategory>> {
    const after = cursor ? decodeCursor(cursor) : null;
    if (cursor && !after) throw invalidCursor();
    const rows = await this.repo.pageCategories(kind, limit, after);
    return toPage(rows, limit, (row) => ({ at: row.createdAt, id: row.id })).map(
      ({ id, name, slug, parentSlug }) => ({ id, name, slug, parentSlug }),
    );
  }

  async search(citySlug: string, query: BusinessSearchQuery): Promise<PageResult<BusinessSummary>> {
    const after = query.cursor ? decodeRankCursor(query.cursor) : null;
    if (query.cursor && !after) throw invalidCursor();
    const cityId = await this.neighborhoods.findActiveCityId(citySlug);
    if (!cityId) throw cityNotFound();

    const origin = await this.originOf(cityId, query.neighborhood);
    const wanted = query.category ? await this.categoryTree(query.category) : null;
    const rows = await this.repo.listPublishable(cityId);
    const details = await this.repo.details(rows.map((row) => row.id));

    const ranked = rows
      .map((row) => this.candidate(row, details, cityId, origin, wanted))
      .filter((candidate) => candidate !== null)
      .sort(byRank);
    const remaining = after ? ranked.filter((c) => byRank(c, after) > 0) : ranked;
    const items = remaining.slice(0, query.limit);
    const hasMore = remaining.length > items.length;
    const last = items.at(-1);
    return new PageResult(
      items.map((candidate) => candidate.summary),
      {
        limit: query.limit,
        hasMore,
        nextCursor: hasMore && last ? encodeRankCursor(last) : null,
      },
    );
  }

  private async originOf(cityId: string, slug: string | undefined): Promise<LocatedPoint | null> {
    if (!slug) return null;
    const row = await this.neighborhoods.findActive(cityId, slug);
    if (!row) throw unknownNeighborhood();
    return {
      point: { latitude: row.centroidLatitude, longitude: row.centroidLongitude },
      precision: row.precision,
    };
  }

  private async categoryTree(slug: string): Promise<ReadonlySet<string>> {
    const all = await this.repo.activeServiceCategories();
    const root = all.find((category) => category.slug === slug);
    if (!root) throw unknownCategory();
    const ids = new Set([root.id]);
    for (let size = 0; size !== ids.size;) {
      size = ids.size;
      for (const category of all) {
        if (category.parentId && ids.has(category.parentId)) ids.add(category.id);
      }
    }
    return ids;
  }

  private candidate(
    row: BusinessRow,
    details: Details,
    cityId: string,
    origin: LocatedPoint | null,
    wanted: ReadonlySet<string> | null,
  ): Candidate | null {
    const offered = details.quoteCategories.filter((item) => item.businessId === row.id);
    const published = details.services.filter((item) => item.businessId === row.id);
    const goods = details.products.filter((item) => item.businessId === row.id);
    if (wanted && ![...offered, ...published].some((item) => wanted.has(item.categoryId))) {
      return null;
    }

    const areas: ServiceArea[] = details.areas.flatMap((area): ServiceArea[] => {
      if (area.businessId !== row.id) return [];
      if (area.areaKind === 'municipality') {
        return area.cityId ? [{ kind: 'municipality', cityId: area.cityId }] : [];
      }
      const { centerLatitude: latitude, centerLongitude: longitude, radiusM } = area;
      if (latitude === null || longitude === null || radiusM === null) return [];
      return [{ kind: 'radius', center: { latitude, longitude }, radiusM }];
    });
    // Quem não declarou área atende no próprio local e não é filtrado.
    if (
      origin &&
      areas.length > 0 &&
      evaluateCoverage(areas, { cityId, location: origin }) === 'not_covered'
    ) {
      return null;
    }

    const points: LocatedPoint[] = details.locations.flatMap((location) =>
      location.businessId === row.id && location.latitude !== null && location.longitude !== null
        ? [
            {
              point: { latitude: location.latitude, longitude: location.longitude },
              precision: location.locationPrecision,
            },
          ]
        : [],
    );
    const nearest = origin
      ? (points
          .filter((target) => target.precision !== 'city')
          .sort(
            (a, b) =>
              haversineDistanceM(origin.point, a.point) - haversineDistanceM(origin.point, b.point),
          )[0] ?? null)
      : null;
    const filled = [
      row.description,
      row.phoneE164,
      points.length > 0,
      offered.length + published.length + goods.length > 0,
    ];
    const score = organicScore({
      match: 1,
      proximity: proximityScore(origin, points),
      completeness: filled.filter(Boolean).length / filled.length,
    });
    return {
      id: row.id,
      score,
      summary: {
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description,
        distanceBucket: distanceBucket(origin, nearest),
        // Com filtro de categoria, a amostra mostra primeiro o que foi procurado.
        services: [...published]
          .sort(
            (a, b) =>
              Number(wanted?.has(b.categoryId) ?? false) -
              Number(wanted?.has(a.categoryId) ?? false),
          )
          .slice(0, 3)
          .map(({ name, priceType, priceMinMinor, priceMaxMinor, priceNote }) => ({
            name,
            priceType,
            priceMinMinor,
            priceMaxMinor,
            priceNote,
          })),
        products: goods
          .slice(0, 3)
          .map(({ name, priceType, priceMinMinor, priceMaxMinor, priceNote }) => ({
            name,
            priceType,
            priceMinMinor,
            priceMaxMinor,
            priceNote,
          })),
      },
    };
  }
}
