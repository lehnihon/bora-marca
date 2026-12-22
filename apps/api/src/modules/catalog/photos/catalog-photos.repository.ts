import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, eq, sql } from 'drizzle-orm';

import { DATABASE, type Database } from '../../../database/client.js';
import {
  catalogMedia,
  mediaAssets,
  mediaVariants,
  products,
  services,
} from '../../../database/schema/index.js';

export type CatalogKind = 'service' | 'product';

/** Só persiste: limite, finalidade e autorização ficam no service. */
@Injectable()
export class CatalogPhotosRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async itemBelongs(kind: CatalogKind, businessId: string, itemId: string): Promise<boolean> {
    const table = kind === 'service' ? services : products;
    const [row] = await this.db
      .select({ id: table.id })
      .from(table)
      .where(and(eq(table.id, itemId), eq(table.businessId, businessId)));
    return row !== undefined;
  }

  private target(kind: CatalogKind, itemId: string) {
    return kind === 'service'
      ? eq(catalogMedia.serviceId, itemId)
      : eq(catalogMedia.productId, itemId);
  }

  async list(kind: CatalogKind, itemId: string) {
    return this.db
      .select({
        mediaId: catalogMedia.mediaId,
        storageKey: mediaVariants.storageKey,
        altText: mediaAssets.altText,
      })
      .from(catalogMedia)
      .innerJoin(mediaAssets, eq(mediaAssets.id, catalogMedia.mediaId))
      .innerJoin(mediaVariants, eq(mediaVariants.mediaId, catalogMedia.mediaId))
      .where(
        and(
          this.target(kind, itemId),
          eq(mediaAssets.status, 'ready'),
          eq(mediaVariants.variantKey, 'card_480'),
          eq(mediaVariants.storageScope, 'private'),
        ),
      )
      .orderBy(asc(catalogMedia.sortOrder), asc(catalogMedia.createdAt));
  }

  /** Fotos de todos os itens do negócio, na ordem de cada item. */
  async listByBusiness(businessId: string) {
    return this.db
      .select({
        serviceId: catalogMedia.serviceId,
        productId: catalogMedia.productId,
        storageKey: mediaVariants.storageKey,
        altText: mediaAssets.altText,
      })
      .from(catalogMedia)
      .innerJoin(mediaAssets, eq(mediaAssets.id, catalogMedia.mediaId))
      .innerJoin(mediaVariants, eq(mediaVariants.mediaId, catalogMedia.mediaId))
      .where(
        and(
          eq(catalogMedia.businessId, businessId),
          eq(mediaAssets.status, 'ready'),
          eq(mediaVariants.variantKey, 'card_480'),
          eq(mediaVariants.storageScope, 'private'),
        ),
      )
      .orderBy(asc(catalogMedia.sortOrder), asc(catalogMedia.createdAt));
  }

  async used(kind: CatalogKind, itemId: string): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(catalogMedia)
      .where(this.target(kind, itemId));
    return row?.total ?? 0;
  }

  /** Inclui sob trava do item, para dois envios simultâneos não passarem do teto. `false` se não há vaga. */
  async add(
    kind: CatalogKind,
    businessId: string,
    itemId: string,
    mediaId: string,
    limit: number,
  ): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${itemId}, 13))`);
      const [row] = await tx
        .select({ total: count() })
        .from(catalogMedia)
        .where(this.target(kind, itemId));
      if ((row?.total ?? 0) >= limit) return false;
      await tx.insert(catalogMedia).values({
        businessId,
        mediaId,
        sortOrder: row?.total ?? 0,
        ...(kind === 'service' ? { serviceId: itemId } : { productId: itemId }),
      });
      return true;
    });
  }

  async remove(kind: CatalogKind, itemId: string, mediaId: string): Promise<boolean> {
    const removed = await this.db
      .delete(catalogMedia)
      .where(and(this.target(kind, itemId), eq(catalogMedia.mediaId, mediaId)))
      .returning({ id: catalogMedia.id });
    return removed.length > 0;
  }
}
