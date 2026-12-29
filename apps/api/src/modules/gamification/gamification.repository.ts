import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, inArray, isNotNull, isNull, or, sql } from 'drizzle-orm';

import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import {
  appointments,
  appointmentStatusHistory,
  availabilityRules,
  businesses,
  businessLocations,
  businessMedia,
  businessMembers,
  businessServiceAreas,
  entitlementGrants,
  levelAchievements,
  levels,
  mediaAssets,
  orders,
  pointTransactions,
  providerUnlocks,
  quotes,
  reviews,
  serviceRequests,
  serviceRequestStatusHistory,
  items,
  user,
} from '../../database/schema/index.js';
import { countedReview } from '../reviews/review.repository.js';

@Injectable()
export class GamificationRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(run: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(run);
  }

  /** Uma conciliação (ou consumo de crédito) por usuário de cada vez, até o fim da transação. */
  async lock(userId: string, tx: DbOrTx): Promise<void> {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`points:${userId}`}))`);
  }

  /** Contratações concluídas e sem contestação em que o usuário foi o cliente, fora do próprio negócio. */
  async completions(userId: string, db: DbOrTx) {
    const found = [];
    for (const [type, table] of [
      ['appointment', appointments],
      ['service_request', serviceRequests],
      ['order', orders],
    ] as const) {
      const rows = await db
        .select({ id: table.id, businessId: table.businessId, at: table.completedAt })
        .from(table)
        .where(
          and(
            eq(table.customerUserId, userId),
            eq(table.status, 'completed'),
            isNotNull(table.completedAt),
            isNull(table.disputeOpenedAt),
            sql`not exists (select 1 from ${businessMembers}
              where ${businessMembers.businessId} = ${table.businessId}
                and ${businessMembers.userId} = ${userId})`,
          ),
        );
      for (const row of rows) {
        if (row.businessId && row.at) {
          found.push({ key: `${type}:${row.id}`, businessId: row.businessId, at: row.at });
        }
      }
    }
    return found;
  }

  publishedReviews(userId: string, db: DbOrTx) {
    return db
      .select({ id: reviews.id, at: reviews.submittedAt })
      .from(reviews)
      .where(and(eq(reviews.authorUserId, userId), countedReview));
  }

  /** Negócios em que o usuário é o dono mais antigo: é quem pontua como fornecedor. */
  async ownedBusinesses(userId: string, db: DbOrTx): Promise<string[]> {
    const rows = await db
      .selectDistinctOn([businessMembers.businessId], {
        businessId: businessMembers.businessId,
        userId: businessMembers.userId,
      })
      .from(businessMembers)
      .where(
        and(
          eq(businessMembers.role, 'owner'),
          eq(businessMembers.status, 'active'),
          sql`${businessMembers.businessId} in (select ${businessMembers.businessId}
            from ${businessMembers} where ${businessMembers.userId} = ${userId})`,
        ),
      )
      .orderBy(businessMembers.businessId, asc(businessMembers.createdAt), asc(businessMembers.id));
    return rows.filter((row) => row.userId === userId).map((row) => row.businessId);
  }

  /** Atendimentos concluídos com o horário confirmado e o instante do início ou da chegada. */
  async starts(businessIds: string[], userId: string, db: DbOrTx) {
    if (businessIds.length === 0) return [];
    const booked = await db
      .select({
        id: appointments.id,
        confirmed: appointments.startsAt,
        started: appointmentStatusHistory.createdAt,
        at: appointments.completedAt,
      })
      .from(appointments)
      .innerJoin(
        appointmentStatusHistory,
        and(
          eq(appointmentStatusHistory.appointmentId, appointments.id),
          eq(appointmentStatusHistory.toStatus, 'in_progress'),
        ),
      )
      .where(
        and(
          inArray(appointments.businessId, businessIds),
          eq(appointments.status, 'completed'),
          isNull(appointments.disputeOpenedAt),
          sql`${appointments.customerUserId} <> ${userId}`,
        ),
      );
    const requested = await db
      .select({
        id: serviceRequests.id,
        confirmed: quotes.proposedStartsAt,
        arrived: serviceRequests.arrivedAt,
        started: serviceRequestStatusHistory.createdAt,
        at: serviceRequests.completedAt,
      })
      .from(serviceRequests)
      .innerJoin(quotes, eq(quotes.id, serviceRequests.acceptedQuoteId))
      .innerJoin(
        serviceRequestStatusHistory,
        and(
          eq(serviceRequestStatusHistory.serviceRequestId, serviceRequests.id),
          eq(serviceRequestStatusHistory.toStatus, 'in_progress'),
        ),
      )
      .where(
        and(
          inArray(serviceRequests.businessId, businessIds),
          eq(serviceRequests.status, 'completed'),
          isNull(serviceRequests.disputeOpenedAt),
          sql`${serviceRequests.customerUserId} <> ${userId}`,
        ),
      );
    return [
      ...booked.map((row) => ({ ...row, key: `appointment:${row.id}` })),
      ...requested.map((row) => ({
        key: `service_request:${row.id}`,
        confirmed: row.confirmed,
        started: row.arrived ?? row.started,
        at: row.at,
      })),
    ];
  }

  /** Descrição, telefone, cidade, horários, área, foto e um item publicado. */
  async completeProfiles(businessIds: string[], db: DbOrTx) {
    if (businessIds.length === 0) return [];
    return db
      .select({ id: businesses.id })
      .from(businesses)
      .where(
        and(
          inArray(businesses.id, businessIds),
          eq(businesses.claimState, 'claimed'),
          eq(businesses.moderationStatus, 'approved'),
          isNotNull(businesses.description),
          isNotNull(businesses.phoneE164),
          sql`exists (select 1 from ${availabilityRules}
            where ${availabilityRules.businessId} = ${businesses.id})`,
          or(
            sql`exists (select 1 from ${businessServiceAreas}
              where ${businessServiceAreas.businessId} = ${businesses.id}
                and ${businessServiceAreas.deletedAt} is null)`,
            sql`exists (select 1 from ${businessLocations}
              where ${businessLocations.businessId} = ${businesses.id}
                and ${businessLocations.deletedAt} is null)`,
          ),
          sql`exists (select 1 from ${businessMedia}
            join ${mediaAssets} on ${mediaAssets.id} = ${businessMedia.mediaId}
            where ${businessMedia.businessId} = ${businesses.id}
              and ${businessMedia.role} = 'logo' and ${mediaAssets.status} = 'ready')`,
          or(
            sql`exists (select 1 from ${items}
              where ${items.businessId} = ${businesses.id}
                and ${items.status} = 'published' and ${items.deletedAt} is null)`,
          ),
        ),
      );
  }

  /** Pontos válidos do dono mais antigo de cada negócio, numa consulta só (medalhas da listagem). */
  async ownerPoints(
    businessIds: readonly string[],
    db: DbOrTx = this.db,
  ): Promise<ReadonlyMap<string, number>> {
    if (businessIds.length === 0) return new Map();
    const owners = await db
      .selectDistinctOn([businessMembers.businessId], {
        businessId: businessMembers.businessId,
        userId: businessMembers.userId,
      })
      .from(businessMembers)
      .where(
        and(
          inArray(businessMembers.businessId, [...businessIds]),
          eq(businessMembers.role, 'owner'),
          eq(businessMembers.status, 'active'),
        ),
      )
      .orderBy(businessMembers.businessId, asc(businessMembers.createdAt), asc(businessMembers.id));
    if (owners.length === 0) return new Map();
    const sums = await db
      .select({
        userId: pointTransactions.userId,
        total: sql<number>`coalesce(sum(${pointTransactions.points}), 0)::int`,
      })
      .from(pointTransactions)
      .where(
        inArray(
          pointTransactions.userId,
          owners.map((owner) => owner.userId),
        ),
      )
      .groupBy(pointTransactions.userId);
    const totals = new Map(sums.map((row) => [row.userId, row.total]));
    return new Map(owners.map((owner) => [owner.businessId, totals.get(owner.userId) ?? 0]));
  }

  /** Dono mais antigo, pontos válidos dele, concluídas em 90 dias e se o negócio está sob sanção. */
  async featuredFacts(businessId: string, since: Date, db: DbOrTx = this.db) {
    const [owner] = await db
      .select({ userId: businessMembers.userId })
      .from(businessMembers)
      .where(
        and(
          eq(businessMembers.businessId, businessId),
          eq(businessMembers.role, 'owner'),
          eq(businessMembers.status, 'active'),
        ),
      )
      .orderBy(asc(businessMembers.createdAt), asc(businessMembers.id))
      .limit(1);
    const [business] = await db
      .select({ status: businesses.moderationStatus })
      .from(businesses)
      .where(eq(businesses.id, businessId));
    let completed = 0;
    for (const table of [appointments, serviceRequests, orders]) {
      const [row] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(table)
        .where(
          and(
            eq(table.businessId, businessId),
            eq(table.status, 'completed'),
            isNull(table.disputeOpenedAt),
            sql`${table.completedAt} >= ${since}`,
          ),
        );
      completed += row?.count ?? 0;
    }
    let points = 0;
    if (owner) {
      const [sum] = await db
        .select({ total: sql<number>`coalesce(sum(${pointTransactions.points}), 0)::int` })
        .from(pointTransactions)
        .where(eq(pointTransactions.userId, owner.userId));
      points = sum?.total ?? 0;
    }
    return {
      hasOwner: owner !== undefined,
      points,
      completed,
      sanctioned: business?.status !== 'approved',
    };
  }

  ledger(userId: string, db: DbOrTx) {
    return db
      .select()
      .from(pointTransactions)
      .where(eq(pointTransactions.userId, userId))
      .orderBy(desc(pointTransactions.createdAt), desc(pointTransactions.id));
  }

  async append(values: (typeof pointTransactions.$inferInsert)[], tx: DbOrTx): Promise<void> {
    if (values.length === 0) return;
    await tx.insert(pointTransactions).values(values).onConflictDoNothing();
  }

  levels(db: DbOrTx = this.db) {
    return db.select().from(levels).orderBy(asc(levels.sortOrder));
  }

  async achieve(userId: string, levelIds: string[], tx: DbOrTx): Promise<void> {
    if (levelIds.length === 0) return;
    await tx
      .insert(levelAchievements)
      .values(levelIds.map((levelId) => ({ userId, levelId })))
      .onConflictDoNothing();
  }

  /** Cria a liberação do nível uma única vez por pessoa (a chave única impede repetir). */
  async createUnlock(userId: string, levelId: string, expiresAt: Date, tx: DbOrTx): Promise<void> {
    await tx.insert(providerUnlocks).values({ userId, levelId, expiresAt }).onConflictDoNothing();
  }

  unlocks(userId: string, db: DbOrTx = this.db) {
    return db
      .select({ unlock: providerUnlocks, endsAt: entitlementGrants.endsAt })
      .from(providerUnlocks)
      .leftJoin(entitlementGrants, eq(entitlementGrants.id, providerUnlocks.grantId))
      .where(eq(providerUnlocks.userId, userId))
      .orderBy(desc(providerUnlocks.createdAt));
  }

  async unlock(userId: string, id: string, tx: DbOrTx) {
    const [row] = await tx
      .select()
      .from(providerUnlocks)
      .where(and(eq(providerUnlocks.id, id), eq(providerUnlocks.userId, userId)))
      .for('update');
    return row;
  }

  /** Fotos extras vigentes do negócio, somadas (teto de 2 ao mesmo tempo). */
  async activeBonus(businessId: string, now: Date, tx: DbOrTx): Promise<number> {
    const [row] = await tx
      .select({ total: sql<number>`coalesce(sum(${entitlementGrants.amount}), 0)::int` })
      .from(entitlementGrants)
      .where(
        and(
          eq(entitlementGrants.businessId, businessId),
          eq(entitlementGrants.featureKey, 'profile_photo_bonus'),
          sql`${entitlementGrants.startsAt} <= ${now} AND ${entitlementGrants.endsAt} > ${now}`,
        ),
      );
    return row?.total ?? 0;
  }

  async lockBusiness(businessId: string, tx: DbOrTx): Promise<void> {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${businessId}, 11))`);
  }

  async activate(
    unlockId: string,
    grant: typeof entitlementGrants.$inferInsert,
    now: Date,
    tx: DbOrTx,
  ): Promise<Date> {
    const [row] = await tx.insert(entitlementGrants).values(grant).returning();
    if (!row) throw new Error('grant not created');
    await tx
      .update(providerUnlocks)
      .set({ activatedAt: now, grantId: row.id })
      .where(eq(providerUnlocks.id, unlockId));
    return row.endsAt;
  }

  async userByEmail(email: string, tx: DbOrTx) {
    const [row] = await tx
      .select({ id: user.id })
      .from(user)
      .where(eq(sql`lower(${user.email})`, email.toLowerCase()));
    return row;
  }

  async transactionById(id: string, tx: DbOrTx) {
    const [row] = await tx.select().from(pointTransactions).where(eq(pointTransactions.id, id));
    return row;
  }
}
