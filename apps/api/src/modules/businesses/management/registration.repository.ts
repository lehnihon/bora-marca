import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, ilike, inArray, isNull, sql } from 'drizzle-orm';

import type { CursorKey } from '../../../common/cursor.js';
import { DATABASE, type Database, type DbOrTx } from '../../../database/client.js';
import {
  businessCapabilities,
  businesses,
  businessLocations,
  businessMembers,
  businessQuoteCategories,
  categories,
  cities,
  user,
} from '../../../database/schema/index.js';

const pendingReview = and(
  eq(businesses.claimState, 'claimed'),
  eq(businesses.moderationStatus, 'pending'),
  isNull(businesses.deletedAt),
);

@Injectable()
export class RegistrationRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(run: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(run);
  }

  async activeCity(slug: string, db: DbOrTx = this.db) {
    const [row] = await db
      .select()
      .from(cities)
      .where(and(eq(cities.slug, slug), eq(cities.status, 'active')));
    return row;
  }

  /** Serializa os cadastros de uma conta: duas abas não criam dois perfis. */
  async lockOwner(userId: string, tx: DbOrTx): Promise<void> {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`business:${userId}`}))`);
  }

  async hasPending(userId: string, tx: DbOrTx): Promise<boolean> {
    const rows = await tx
      .select({ id: businesses.id })
      .from(businessMembers)
      .innerJoin(businesses, eq(businesses.id, businessMembers.businessId))
      .where(and(eq(businessMembers.userId, userId), pendingReview))
      .limit(1);
    return rows.length > 0;
  }

  async slugTaken(slug: string, tx: DbOrTx): Promise<boolean> {
    const rows = await tx
      .select({ id: businesses.id })
      .from(businesses)
      .where(and(eq(businesses.slug, slug), isNull(businesses.deletedAt)));
    return rows.length > 0;
  }

  async create(
    values: {
      cityId: string;
      slug: string;
      name: string;
      phoneE164: string;
      ownerUserId: string;
      categoryIds: string[];
      latitude: number | null;
      longitude: number | null;
      district: string;
    },
    tx: DbOrTx,
  ): Promise<string> {
    const { cityId, slug, name, phoneE164 } = values;
    const [business] = await tx
      .insert(businesses)
      .values({ cityId, slug, name, phoneE164, claimState: 'claimed' })
      .returning({ id: businesses.id });
    if (!business) throw new Error('business not created');
    const businessId = business.id;
    await tx.insert(businessMembers).values({
      businessId,
      userId: values.ownerUserId,
      role: 'owner',
      status: 'active',
      joinedAt: new Date(),
    });
    await tx.insert(businessCapabilities).values({ businessId, capability: 'on_demand_services' });
    await tx
      .insert(businessQuoteCategories)
      .values(values.categoryIds.map((categoryId) => ({ businessId, categoryId })));
    const located = values.latitude !== null && values.longitude !== null;
    await tx.insert(businessLocations).values({
      businessId,
      name: 'Atendimento',
      district: values.district,
      latitude: values.latitude,
      longitude: values.longitude,
      locationPrecision: located ? 'neighborhood' : 'city',
      coordinatesSource: located ? 'neighborhood_centroid' : null,
      isPrimary: true,
    });
    return businessId;
  }

  /** Perfis sem responsável, na mesma cidade, com nome parecido. */
  similar(cityId: string, name: string) {
    const term = `%${name.replace(/[\\%_]/g, '\\$&')}%`;
    return this.db
      .select({ slug: businesses.slug, name: businesses.name })
      .from(businesses)
      .where(
        and(
          eq(businesses.cityId, cityId),
          eq(businesses.claimState, 'unclaimed'),
          eq(businesses.moderationStatus, 'approved'),
          isNull(businesses.deletedAt),
          ilike(businesses.name, term),
        ),
      )
      .orderBy(asc(businesses.name))
      .limit(5);
  }

  private reviewRows(db: DbOrTx) {
    return db
      .select({
        business: businesses,
        cityName: cities.name,
        neighborhoodName: businessLocations.district,
        ownerUserId: user.id,
        ownerName: user.name,
        ownerEmail: user.email,
      })
      .from(businesses)
      .innerJoin(cities, eq(cities.id, businesses.cityId))
      .innerJoin(
        businessMembers,
        and(eq(businessMembers.businessId, businesses.id), eq(businessMembers.role, 'owner')),
      )
      .innerJoin(user, eq(user.id, businessMembers.userId))
      .leftJoin(
        businessLocations,
        and(
          eq(businessLocations.businessId, businesses.id),
          eq(businessLocations.isPrimary, true),
          isNull(businessLocations.deletedAt),
        ),
      )
      .$dynamic();
  }

  /** Fila de aprovação, das mais antigas; devolve `limit + 1` linhas. */
  queue(limit: number, after: CursorKey | null) {
    const at = sql`date_trunc('milliseconds', ${businesses.createdAt})`;
    return this.reviewRows(this.db)
      .where(
        and(
          pendingReview,
          after
            ? sql`(${at}, ${businesses.id}) > (${after.at.toISOString()}::timestamptz, ${after.id}::uuid)`
            : undefined,
        ),
      )
      .orderBy(asc(at), asc(businesses.id))
      .limit(limit + 1);
  }

  async review(businessId: string, db: DbOrTx = this.db) {
    const [row] = await this.reviewRows(db).where(eq(businesses.id, businessId));
    return row;
  }

  categoryNames(businessIds: string[], db: DbOrTx = this.db) {
    if (businessIds.length === 0) return Promise.resolve([]);
    return db
      .select({ businessId: businessQuoteCategories.businessId, name: categories.name })
      .from(businessQuoteCategories)
      .innerJoin(categories, eq(categories.id, businessQuoteCategories.categoryId))
      .where(inArray(businessQuoteCategories.businessId, businessIds))
      .orderBy(asc(categories.name));
  }

  /** Só decide o que ainda está pendente; `false` indica decisão concorrente. */
  async decide(businessId: string, status: 'approved' | 'rejected', tx: DbOrTx) {
    const rows = await tx
      .update(businesses)
      .set({ moderationStatus: status, updatedAt: new Date() })
      .where(and(eq(businesses.id, businessId), pendingReview))
      .returning({ id: businesses.id });
    return rows.length > 0;
  }
}
