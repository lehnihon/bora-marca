import { Inject, Injectable } from '@nestjs/common';
import { and, eq, inArray } from 'drizzle-orm';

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
        ),
      );
  }
}
