import { Inject, Injectable } from '@nestjs/common';
import { and, eq, inArray, sql } from 'drizzle-orm';

import { DATABASE, type Database } from '../../../database/client.js';
import {
  businessMedia,
  catalogMedia,
  mediaAssets,
  mediaVariants,
} from '../../../database/schema/index.js';

export type VariantRow = typeof mediaVariants.$inferSelect;

/** Persistência da publicação de derivados Pro; a decisão de publicar ou retirar fica no publisher. */
@Injectable()
export class PublicMediaRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /** Derivados privados prontos das mídias do perfil: logo, capa, galeria e fotos de serviço e produto. */
  async privateVariants(businessId: string): Promise<VariantRow[]> {
    const profile = await this.db
      .select({ variant: mediaVariants })
      .from(businessMedia)
      .innerJoin(mediaAssets, eq(mediaAssets.id, businessMedia.mediaId))
      .innerJoin(mediaVariants, eq(mediaVariants.mediaId, mediaAssets.id))
      .where(
        and(
          eq(businessMedia.businessId, businessId),
          eq(mediaAssets.status, 'ready'),
          eq(mediaVariants.storageScope, 'private'),
          eq(mediaAssets.mediaKind, 'image'),
        ),
      );
    const catalog = await this.db
      .select({ variant: mediaVariants })
      .from(catalogMedia)
      .innerJoin(mediaAssets, eq(mediaAssets.id, catalogMedia.mediaId))
      .innerJoin(mediaVariants, eq(mediaVariants.mediaId, mediaAssets.id))
      .where(
        and(
          eq(catalogMedia.businessId, businessId),
          eq(mediaAssets.status, 'ready'),
          eq(mediaVariants.storageScope, 'private'),
          eq(mediaAssets.mediaKind, 'image'),
        ),
      );
    return [...profile, ...catalog].map((row) => row.variant);
  }

  /** Derivados públicos já publicados do negócio, vinculados ou não (inclui mídia que saiu do perfil). */
  async publicVariants(businessId: string): Promise<VariantRow[]> {
    const rows = await this.db
      .select({ variant: mediaVariants })
      .from(mediaAssets)
      .innerJoin(mediaVariants, eq(mediaVariants.mediaId, mediaAssets.id))
      .where(and(eq(mediaAssets.businessId, businessId), eq(mediaVariants.storageScope, 'public')));
    return rows.map((row) => row.variant);
  }

  async insertPublic(variant: VariantRow, storageKey: string): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx
        .insert(mediaVariants)
        .values({
          mediaId: variant.mediaId,
          variantKey: variant.variantKey,
          format: variant.format,
          storageScope: 'public',
          storageKey,
          mimeType: variant.mimeType,
          width: variant.width,
          height: variant.height,
          byteSize: variant.byteSize,
          checksumSha256: variant.checksumSha256,
        })
        .onConflictDoNothing();
      await tx
        .update(mediaAssets)
        .set({ visibility: 'public_profile', updatedAt: sql`now()` })
        .where(eq(mediaAssets.id, variant.mediaId));
    });
  }

  async deletePublic(variantIds: readonly string[], mediaIds: readonly string[]): Promise<void> {
    if (variantIds.length === 0) return;
    await this.db.transaction(async (tx) => {
      await tx.delete(mediaVariants).where(inArray(mediaVariants.id, [...variantIds]));
      await tx
        .update(mediaAssets)
        .set({ visibility: 'private', updatedAt: sql`now()` })
        .where(inArray(mediaAssets.id, [...mediaIds]));
    });
  }

  /** Negócios que ainda têm derivado público, para a varredura corrigir o que ficou para trás. */
  async businessesWithPublic(): Promise<string[]> {
    const rows = await this.db
      .selectDistinct({ businessId: mediaAssets.businessId })
      .from(mediaAssets)
      .innerJoin(mediaVariants, eq(mediaVariants.mediaId, mediaAssets.id))
      .where(eq(mediaVariants.storageScope, 'public'));
    return rows.flatMap((row) => row.businessId ?? []);
  }
}
