import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, gt, inArray, isNull, lte, ne, sql } from 'drizzle-orm';

import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import {
  businesses,
  businessMembers,
  entitlementGrants,
  planFeatures,
  plans,
  products,
  services,
  subscriptions,
  user,
} from '../../database/schema/index.js';

export type SubscriptionRow = typeof subscriptions.$inferSelect;

const LIVE = ['trialing', 'active', 'comped'] as const;
const live = (now: Date) =>
  and(
    inArray(subscriptions.status, [...LIVE]),
    lte(subscriptions.startsAt, now),
    gt(subscriptions.currentPeriodEnd, now),
  );

@Injectable()
export class SubscriptionRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(run: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(run);
  }

  /** Vigentes de um titular; a data decide, mesmo antes de o status ser atualizado. */
  liveFor(userId: string, now: Date, db: DbOrTx = this.db) {
    return db
      .select({ subscription: subscriptions, code: plans.code, businessName: businesses.name })
      .from(subscriptions)
      .innerJoin(plans, eq(plans.id, subscriptions.planId))
      .leftJoin(businesses, eq(businesses.id, subscriptions.businessId))
      .where(and(eq(subscriptions.userId, userId), live(now)))
      .orderBy(asc(subscriptions.startsAt));
  }

  /** Negócios, entre os informados, com plano profissional vigente. */
  async professionalAmong(businessIds: readonly string[], now: Date, db: DbOrTx = this.db) {
    if (businessIds.length === 0) return new Set<string>();
    const rows = await db
      .select({ businessId: subscriptions.businessId })
      .from(subscriptions)
      .where(and(inArray(subscriptions.businessId, [...businessIds]), live(now)));
    return new Set(rows.flatMap((row) => row.businessId ?? []));
  }

  async feature(planCode: string, key: string, db: DbOrTx = this.db): Promise<number | null> {
    const [row] = await db
      .select({ limit: planFeatures.numericLimit })
      .from(planFeatures)
      .innerJoin(plans, eq(plans.id, planFeatures.planId))
      .where(
        and(
          eq(plans.code, planCode),
          eq(planFeatures.featureKey, key),
          eq(planFeatures.enabled, true),
        ),
      );
    return row?.limit ?? null;
  }

  /** Itens publicados do negócio, sem contar o que está sendo salvo. Trava o negócio. */
  async publishedItems(businessId: string, except: string | null, tx: DbOrTx): Promise<number> {
    await tx
      .select({ id: businesses.id })
      .from(businesses)
      .where(eq(businesses.id, businessId))
      .for('update');
    let total = 0;
    for (const table of [products, services]) {
      const [row] = await tx
        .select({ total: sql<number>`count(*)::int` })
        .from(table)
        .where(
          and(
            eq(table.businessId, businessId),
            eq(table.status, 'published'),
            isNull(table.deletedAt),
            except ? ne(table.id, except) : undefined,
          ),
        );
      total += row?.total ?? 0;
    }
    return total;
  }

  async userByEmail(email: string, db: DbOrTx) {
    const [row] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(sql`lower(${user.email})`, email.toLowerCase()));
    return row;
  }

  async managedBusiness(slug: string, userId: string, db: DbOrTx = this.db) {
    const [row] = await db
      .select({ id: businesses.id })
      .from(businesses)
      .innerJoin(businessMembers, eq(businessMembers.businessId, businesses.id))
      .where(
        and(
          eq(businesses.slug, slug),
          eq(businessMembers.userId, userId),
          eq(businessMembers.status, 'active'),
          inArray(businessMembers.role, ['owner', 'manager']),
          isNull(businesses.deletedAt),
        ),
      );
    return row;
  }

  async plan(code: string, db: DbOrTx = this.db) {
    const [row] = await db.select().from(plans).where(eq(plans.code, code));
    return row;
  }

  /** Marca como encerradas as que já passaram do fim, liberando uma nova concessão. */
  async expireOverdue(now: Date, tx: DbOrTx) {
    return tx
      .update(subscriptions)
      .set({ status: 'expired', version: sql`${subscriptions.version} + 1` })
      .where(
        and(inArray(subscriptions.status, [...LIVE]), lte(subscriptions.currentPeriodEnd, now)),
      )
      .returning();
  }

  async lockBusiness(businessId: string, tx: DbOrTx) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${businessId}, 11))`);
  }

  async businessBySlug(slug: string, db: DbOrTx = this.db) {
    const [row] = await db
      .select({ id: businesses.id })
      .from(businesses)
      .where(and(eq(businesses.slug, slug), isNull(businesses.deletedAt)));
    return row;
  }

  async insertGrant(values: typeof entitlementGrants.$inferInsert, tx: DbOrTx) {
    const [row] = await tx.insert(entitlementGrants).values(values).returning();
    return row;
  }

  /** Fotos extras ainda dentro do prazo, somadas. */
  async activeBonus(businessId: string, now: Date, db: DbOrTx = this.db): Promise<number> {
    const [row] = await db
      .select({ total: sql<number>`coalesce(sum(${entitlementGrants.amount}), 0)::int` })
      .from(entitlementGrants)
      .where(
        and(
          eq(entitlementGrants.businessId, businessId),
          eq(entitlementGrants.featureKey, 'profile_photo_bonus'),
          lte(entitlementGrants.startsAt, now),
          gt(entitlementGrants.endsAt, now),
        ),
      );
    return row?.total ?? 0;
  }

  async insert(values: typeof subscriptions.$inferInsert, tx: DbOrTx) {
    const [row] = await tx.insert(subscriptions).values(values).onConflictDoNothing().returning();
    return row;
  }

  list(now: Date, id?: string) {
    return this.db
      .select({
        subscription: subscriptions,
        code: plans.code,
        email: user.email,
        businessName: businesses.name,
      })
      .from(subscriptions)
      .innerJoin(plans, eq(plans.id, subscriptions.planId))
      .innerJoin(user, eq(user.id, subscriptions.userId))
      .leftJoin(businesses, eq(businesses.id, subscriptions.businessId))
      .where(id ? eq(subscriptions.id, id) : live(now))
      .orderBy(asc(subscriptions.currentPeriodEnd))
      .limit(200);
  }

  async lock(id: string, tx: DbOrTx) {
    const [row] = await tx
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.id, id))
      .for('update');
    return row;
  }

  async cancel(row: SubscriptionRow, reason: string, tx: DbOrTx) {
    await tx
      .update(subscriptions)
      .set({
        status: 'cancelled',
        cancelledAt: new Date(),
        cancellationReason: reason,
        version: row.version + 1,
      })
      .where(eq(subscriptions.id, row.id));
  }
}
