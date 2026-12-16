import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';

import type { CursorKey } from '../../../common/cursor.js';
import { DATABASE, type Database } from '../../../database/client.js';
import {
  businesses,
  businessLocations,
  businessQuoteCategories,
  businessServiceAreas,
  categories,
  products,
  services,
} from '../../../database/schema/index.js';

export type BusinessRow = typeof businesses.$inferSelect;

@Injectable()
export class DiscoveryRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /** De serviço e de produto; os `id`s não colidem entre os tipos. */
  activeCategories() {
    return this.db
      .select({
        id: categories.id,
        parentId: categories.parentId,
        kind: categories.kind,
        slug: categories.slug,
        name: categories.name,
      })
      .from(categories)
      .where(and(eq(categories.isActive, true), isNull(categories.deletedAt)));
  }

  /** Devolve `limit + 1` linhas, na ordem de cadastro. */
  async pageCategories(kind: 'service' | 'product', limit: number, after: CursorKey | null) {
    const parent = alias(categories, 'parent');
    const at = sql`date_trunc('milliseconds', ${categories.createdAt})`;
    return this.db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        parentSlug: parent.slug,
        createdAt: categories.createdAt,
      })
      .from(categories)
      .leftJoin(
        parent,
        and(
          eq(parent.id, categories.parentId),
          eq(parent.isActive, true),
          isNull(parent.deletedAt),
        ),
      )
      .where(
        and(
          eq(categories.kind, kind),
          eq(categories.isActive, true),
          isNull(categories.deletedAt),
          after
            ? sql`(${at}, ${categories.id}) > (${after.at.toISOString()}::timestamptz, ${after.id}::uuid)`
            : undefined,
        ),
      )
      .orderBy(asc(at), asc(categories.id))
      .limit(limit + 1);
  }

  /** Publicáveis da cidade: reivindicados, aprovados, sem exclusão nem oposição. */
  listPublishable(cityId: string): Promise<BusinessRow[]> {
    return this.db
      .select()
      .from(businesses)
      .where(
        and(
          eq(businesses.cityId, cityId),
          eq(businesses.claimState, 'claimed'),
          eq(businesses.moderationStatus, 'approved'),
          isNull(businesses.deletedAt),
          isNull(businesses.publicSourceOptOutAt),
        ),
      );
  }

  async details(businessIds: string[]) {
    if (businessIds.length === 0) {
      return { locations: [], areas: [], quoteCategories: [], services: [], products: [] };
    }
    const [locations, areas, quoteCategories, published, goods] = await Promise.all([
      this.db
        .select()
        .from(businessLocations)
        .where(
          and(
            inArray(businessLocations.businessId, businessIds),
            isNull(businessLocations.deletedAt),
          ),
        ),
      this.db
        .select()
        .from(businessServiceAreas)
        .where(
          and(
            inArray(businessServiceAreas.businessId, businessIds),
            isNull(businessServiceAreas.deletedAt),
          ),
        ),
      this.db
        .select()
        .from(businessQuoteCategories)
        .where(
          and(
            inArray(businessQuoteCategories.businessId, businessIds),
            eq(businessQuoteCategories.isActive, true),
          ),
        ),
      this.db
        .select()
        .from(services)
        .where(
          and(
            inArray(services.businessId, businessIds),
            eq(services.status, 'published'),
            isNull(services.deletedAt),
          ),
        )
        .orderBy(asc(services.createdAt), asc(services.id)),
      this.db
        .select()
        .from(products)
        .where(
          and(
            inArray(products.businessId, businessIds),
            eq(products.status, 'published'),
            eq(products.isAvailable, true),
            isNull(products.deletedAt),
          ),
        )
        .orderBy(asc(products.createdAt), asc(products.id)),
    ]);
    return { locations, areas, quoteCategories, services: published, products: goods };
  }
}
