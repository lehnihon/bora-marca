import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, isNull } from 'drizzle-orm';

import { DATABASE, type Database } from '../../../database/client.js';
import { businesses, cities, favorites } from '../../../database/schema/index.js';

/** Só negócio que aparece na descoberta pode ser favorito. */
const visible = and(
  eq(businesses.claimState, 'claimed'),
  eq(businesses.moderationStatus, 'approved'),
  eq(cities.status, 'active'),
  isNull(businesses.deletedAt),
);

@Injectable()
export class FavoritesRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  list(userId: string) {
    return this.db
      .select({
        businessId: businesses.id,
        name: businesses.name,
        slug: businesses.slug,
        cityId: businesses.cityId,
        phoneE164: businesses.phoneE164,
        catalogVisible: businesses.catalogVisible,
        whatsappEnabled: businesses.whatsappEnabled,
      })
      .from(favorites)
      .innerJoin(businesses, eq(businesses.id, favorites.businessId))
      .innerJoin(cities, eq(cities.id, businesses.cityId))
      .where(and(eq(favorites.userId, userId), visible))
      .orderBy(desc(favorites.createdAt));
  }

  async isVisible(businessId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ id: businesses.id })
      .from(businesses)
      .innerJoin(cities, eq(cities.id, businesses.cityId))
      .where(and(eq(businesses.id, businessId), visible));
    return Boolean(row);
  }

  async add(userId: string, businessId: string): Promise<void> {
    await this.db.insert(favorites).values({ userId, businessId }).onConflictDoNothing();
  }

  async remove(userId: string, businessId: string): Promise<void> {
    await this.db
      .delete(favorites)
      .where(and(eq(favorites.userId, userId), eq(favorites.businessId, businessId)));
  }
}
