import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, eq, inArray, ne, sql } from 'drizzle-orm';

import { DATABASE, type Database } from '../../../database/client.js';
import { businessMedia, mediaAssets, mediaVariants } from '../../../database/schema/index.js';

/** Tamanho usado nas listas e no formulário. */
const LOGO_VARIANT = 'logo_192';

@Injectable()
export class BusinessMediaRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /** Troca a logo numa transação; devolve a mídia que deixou de ser usada. */
  async replaceLogo(businessId: string, mediaId: string | null): Promise<string | undefined> {
    return this.db.transaction(async (tx) => {
      const [previous] = await tx
        .delete(businessMedia)
        .where(and(eq(businessMedia.businessId, businessId), eq(businessMedia.role, 'logo')))
        .returning({ mediaId: businessMedia.mediaId });
      if (mediaId) {
        await tx
          .insert(businessMedia)
          .values({ businessId, mediaId, role: 'logo', isPrimary: true });
      }
      return previous && previous.mediaId !== mediaId ? previous.mediaId : undefined;
    });
  }

  async logoKeys(businessIds: readonly string[]) {
    if (businessIds.length === 0) return [];
    return this.db
      .select({ businessId: businessMedia.businessId, storageKey: mediaVariants.storageKey })
      .from(businessMedia)
      .innerJoin(mediaAssets, eq(mediaAssets.id, businessMedia.mediaId))
      .innerJoin(mediaVariants, eq(mediaVariants.mediaId, businessMedia.mediaId))
      .where(
        and(
          inArray(businessMedia.businessId, [...businessIds]),
          eq(businessMedia.role, 'logo'),
          eq(mediaAssets.status, 'ready'),
          eq(mediaVariants.variantKey, LOGO_VARIANT),
          eq(mediaVariants.storageScope, 'private'),
        ),
      );
  }

  /** Capa e galeria em ordem de envio, com o derivado de cartão. */
  async gallery(businessId: string) {
    return this.db
      .select({
        mediaId: businessMedia.mediaId,
        role: businessMedia.role,
        storageKey: mediaVariants.storageKey,
        altText: mediaAssets.altText,
      })
      .from(businessMedia)
      .innerJoin(mediaAssets, eq(mediaAssets.id, businessMedia.mediaId))
      .innerJoin(mediaVariants, eq(mediaVariants.mediaId, businessMedia.mediaId))
      .where(
        and(
          eq(businessMedia.businessId, businessId),
          ne(businessMedia.role, 'logo'),
          eq(mediaAssets.status, 'ready'),
          eq(mediaVariants.variantKey, 'card_480'),
          eq(mediaVariants.storageScope, 'private'),
        ),
      )
      .orderBy(asc(businessMedia.role), asc(businessMedia.sortOrder), asc(businessMedia.createdAt));
  }

  /**
   * Inclui a mídia sob o limite do plano, na mesma transação e sob lock do negócio para que dois envios
   * simultâneos não passem do teto. A capa substitui a anterior. Devolve `null` se não há vaga.
   */
  async add(
    businessId: string,
    mediaId: string,
    role: 'cover' | 'gallery',
    limit: number,
  ): Promise<{ readonly ok: boolean; readonly replaced?: string }> {
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${businessId}, 7))`);
      let replaced: string | undefined;
      if (role === 'cover') {
        const [previous] = await tx
          .delete(businessMedia)
          .where(and(eq(businessMedia.businessId, businessId), eq(businessMedia.role, 'cover')))
          .returning({ mediaId: businessMedia.mediaId });
        replaced = previous && previous.mediaId !== mediaId ? previous.mediaId : undefined;
      }
      const [used] = await tx
        .select({ total: count() })
        .from(businessMedia)
        .where(eq(businessMedia.businessId, businessId));
      if ((used?.total ?? 0) >= limit) return { ok: false };
      await tx
        .insert(businessMedia)
        .values({ businessId, mediaId, role, isPrimary: role === 'cover' })
        .onConflictDoNothing();
      return replaced ? { ok: true, replaced } : { ok: true };
    });
  }

  async used(businessId: string): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(businessMedia)
      .where(eq(businessMedia.businessId, businessId));
    return row?.total ?? 0;
  }

  /** Remove só capa/galeria; a logo tem rota própria. */
  async remove(businessId: string, mediaId: string): Promise<boolean> {
    const rows = await this.db
      .delete(businessMedia)
      .where(
        and(
          eq(businessMedia.businessId, businessId),
          eq(businessMedia.mediaId, mediaId),
          ne(businessMedia.role, 'logo'),
        ),
      )
      .returning({ id: businessMedia.id });
    return rows.length > 0;
  }
}
