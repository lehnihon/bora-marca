import { Inject, Injectable } from '@nestjs/common';
import { and, eq, isNull, sql } from 'drizzle-orm';

import { DATABASE, type Database, type DbOrTx } from '../../../database/client.js';
import { businesses, businessLocations, cities } from '../../../database/schema/index.js';

export type BusinessLocationRow = typeof businessLocations.$inferSelect;
export type BusinessLocationChanges = Pick<
  typeof businessLocations.$inferInsert,
  | 'addressLine1'
  | 'addressLine2'
  | 'postalCode'
  | 'district'
  | 'city'
  | 'latitude'
  | 'longitude'
  | 'locationPrecision'
  | 'coordinatesSource'
  | 'accuracyM'
  | 'geocodedAt'
  | 'geocodingProvider'
  | 'locationVisibility'
>;

@Injectable()
export class BusinessLocationRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(work: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(work);
  }

  async city(cityId: string, tx: DbOrTx) {
    const [row] = await tx
      .select({ name: cities.name, slug: cities.slug, stateCode: cities.stateCode })
      .from(cities)
      .where(eq(cities.id, cityId));
    return row;
  }

  /** Serializa edições do mesmo negócio: só existe uma unidade principal. */
  async lockBusiness(businessId: string, tx: DbOrTx): Promise<void> {
    await tx
      .select({ id: businesses.id })
      .from(businesses)
      .where(eq(businesses.id, businessId))
      .for('update');
  }

  async primary(businessId: string, tx: DbOrTx): Promise<BusinessLocationRow | undefined> {
    const [row] = await tx
      .select()
      .from(businessLocations)
      .where(
        and(
          eq(businessLocations.businessId, businessId),
          eq(businessLocations.isPrimary, true),
          isNull(businessLocations.deletedAt),
        ),
      );
    return row;
  }

  async savePrimary(
    businessId: string,
    existingId: string | undefined,
    changes: BusinessLocationChanges,
    tx: DbOrTx,
  ): Promise<void> {
    if (existingId) {
      await tx
        .update(businessLocations)
        .set({ ...changes, updatedAt: sql`now()` })
        .where(eq(businessLocations.id, existingId));
      return;
    }
    await tx
      .insert(businessLocations)
      .values({ ...changes, businessId, name: 'Principal', isPrimary: true });
  }
}
