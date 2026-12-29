import { Inject, Injectable } from '@nestjs/common';
import type { ReviewSource } from '@bora-marca/contracts';
import { and, asc, desc, eq, inArray, isNotNull, isNull, lt, or, sql } from 'drizzle-orm';

import type { CursorKey } from '../../common/cursor.js';
import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import {
  appointments,
  businesses,
  businessMembers,
  orders,
  reviewReports,
  reviewRevisions,
  reviews,
  serviceRequests,
  user,
  userProfiles,
} from '../../database/schema/index.js';

export type ReviewRow = typeof reviews.$inferSelect;

export interface SourceFacts {
  readonly businessId: string | null;
  readonly customerUserId: string;
  readonly status: string;
  readonly completedAt: Date | null;
  readonly disputeOpenedAt: Date | null;
}

const SOURCES = {
  appointment: { table: appointments, column: reviews.appointmentId },
  service_request: { table: serviceRequests, column: reviews.serviceRequestId },
  order: { table: orders, column: reviews.orderId },
} as const;

/** Só conta avaliação publicada de contratação que segue sem contestação. */
export const countedReview = sql`${reviews.status} = 'published'
  AND NOT EXISTS (SELECT 1 FROM ${appointments} WHERE ${appointments.id} = ${reviews.appointmentId} AND ${appointments.disputeOpenedAt} IS NOT NULL)
  AND NOT EXISTS (SELECT 1 FROM ${serviceRequests} WHERE ${serviceRequests.id} = ${reviews.serviceRequestId} AND ${serviceRequests.disputeOpenedAt} IS NOT NULL)
  AND NOT EXISTS (SELECT 1 FROM ${orders} WHERE ${orders.id} = ${reviews.orderId} AND ${orders.disputeOpenedAt} IS NOT NULL)`;

@Injectable()
export class ReviewRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(run: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(run);
  }

  /** A origem travada é a prova de elegibilidade e serializa envios repetidos. */
  async source(type: ReviewSource, id: string, db: DbOrTx = this.db, lock = false) {
    const { table } = SOURCES[type];
    const query = db
      .select({
        businessId: table.businessId,
        customerUserId: table.customerUserId,
        status: table.status,
        completedAt: table.completedAt,
        disputeOpenedAt: table.disputeOpenedAt,
      })
      .from(table)
      .where(eq(table.id, id));
    const [row] = await (lock ? query.for('update') : query);
    return row satisfies SourceFacts | undefined;
  }

  async isMember(businessId: string, userId: string, db: DbOrTx = this.db): Promise<boolean> {
    const rows = await db
      .select({ id: businessMembers.id })
      .from(businessMembers)
      .where(
        and(
          eq(businessMembers.businessId, businessId),
          eq(businessMembers.userId, userId),
          eq(businessMembers.status, 'active'),
        ),
      );
    return rows.length > 0;
  }

  async bySource(type: ReviewSource, id: string, db: DbOrTx = this.db) {
    const [row] = await db.select().from(reviews).where(eq(SOURCES[type].column, id));
    return row;
  }

  async find(id: string, db: DbOrTx = this.db) {
    const [row] = await db.select().from(reviews).where(eq(reviews.id, id));
    return row;
  }

  async lock(id: string, tx: DbOrTx) {
    const [row] = await tx.select().from(reviews).where(eq(reviews.id, id)).for('update');
    return row;
  }

  async insert(values: typeof reviews.$inferInsert, tx: DbOrTx): Promise<ReviewRow> {
    const [row] = await tx.insert(reviews).values(values).returning();
    if (!row) throw new Error('review insert returned no row');
    await this.revision(row, tx);
    return row;
  }

  async revise(row: ReviewRow, rating: number, tx: DbOrTx) {
    const [updated] = await tx
      .update(reviews)
      .set({ rating, currentRevision: row.currentRevision + 1 })
      .where(eq(reviews.id, row.id))
      .returning();
    if (!updated) throw new Error('review update returned no row');
    await this.revision(updated, tx);
    return updated;
  }

  private async revision(row: ReviewRow, tx: DbOrTx) {
    await tx.insert(reviewRevisions).values({
      reviewId: row.id,
      revisionNumber: row.currentRevision,
      rating: row.rating,
      editedByUserId: row.authorUserId,
    });
  }

  async business(slug: string) {
    const [row] = await this.db
      .select({ id: businesses.id, name: businesses.name })
      .from(businesses)
      .where(
        and(
          eq(businesses.slug, slug),
          eq(businesses.claimState, 'claimed'),
          eq(businesses.moderationStatus, 'approved'),
          isNull(businesses.deletedAt),
        ),
      );
    return row;
  }

  async summary(businessId: string) {
    const [row] = await this.db
      .select({
        average: sql<number | null>`round(avg(${reviews.rating}), 1)::float`,
        count: sql<number>`count(*)::int`,
      })
      .from(reviews)
      .where(and(eq(reviews.businessId, businessId), countedReview));
    return row ?? { average: null, count: 0 };
  }

  /** Média sem arredondar e volume, por negócio, para o ranking. */
  async summaries(businessIds: readonly string[]) {
    if (businessIds.length === 0) return new Map<string, { average: number; count: number }>();
    const rows = await this.db
      .select({
        businessId: reviews.businessId,
        average: sql<number>`avg(${reviews.rating})::float`,
        count: sql<number>`count(*)::int`,
      })
      .from(reviews)
      .where(and(inArray(reviews.businessId, [...businessIds]), countedReview))
      .groupBy(reviews.businessId);
    return new Map(rows.map((row) => [row.businessId, row]));
  }

  /** Da mais recente para a mais antiga; `after` é a última já devolvida. */
  latest(businessId: string, limit: number, after: CursorKey | null) {
    return this.db
      .select({
        review: reviews,
        name: user.name,
        displayName: userProfiles.displayName,
      })
      .from(reviews)
      .innerJoin(user, eq(user.id, reviews.authorUserId))
      .leftJoin(userProfiles, eq(userProfiles.userId, reviews.authorUserId))
      .where(
        and(
          eq(reviews.businessId, businessId),
          countedReview,
          after
            ? or(
                lt(reviews.submittedAt, after.at),
                and(eq(reviews.submittedAt, after.at), lt(reviews.id, after.id)),
              )
            : undefined,
        ),
      )
      .orderBy(desc(reviews.submittedAt), desc(reviews.id))
      .limit(limit);
  }

  /** Para os avisos: o negócio avaliado e quem o administra. */
  async noticeFacts(businessId: string, tx: DbOrTx) {
    const [business] = await tx
      .select({ name: businesses.name, slug: businesses.slug, cityId: businesses.cityId })
      .from(businesses)
      .where(eq(businesses.id, businessId));
    const managers = await tx
      .select({ userId: businessMembers.userId })
      .from(businessMembers)
      .where(
        and(
          eq(businessMembers.businessId, businessId),
          eq(businessMembers.status, 'active'),
          inArray(businessMembers.role, ['owner', 'manager']),
        ),
      );
    return business ? { ...business, managers: managers.map((row) => row.userId) } : undefined;
  }

  async report(values: typeof reviewReports.$inferInsert, tx: DbOrTx): Promise<boolean> {
    const rows = await tx.insert(reviewReports).values(values).onConflictDoNothing().returning();
    return rows.length > 0;
  }

  async appeal(reviewId: string, reason: string, tx: DbOrTx) {
    const [row] = await tx
      .update(reviews)
      .set({ appealReason: reason, appealedAt: new Date() })
      .where(eq(reviews.id, reviewId))
      .returning();
    if (!row) throw new Error('review update returned no row');
    return row;
  }

  pendingAppeals() {
    return this.db
      .select({ review: reviews, businessName: businesses.name })
      .from(reviews)
      .innerJoin(businesses, eq(businesses.id, reviews.businessId))
      .where(and(isNotNull(reviews.appealedAt), isNull(reviews.appealDecidedAt)))
      .orderBy(asc(reviews.appealedAt))
      .limit(100);
  }

  async decideAppeal(reviewId: string, restore: boolean, reason: string, tx: DbOrTx) {
    await tx
      .update(reviews)
      .set({
        ...(restore ? { status: 'published' as const } : {}),
        appealDecision: restore ? 'restored' : 'upheld',
        appealDecisionReason: reason,
        appealDecidedAt: new Date(),
      })
      .where(eq(reviews.id, reviewId));
  }

  openReports() {
    return this.db
      .select({ report: reviewReports, review: reviews, businessName: businesses.name })
      .from(reviewReports)
      .innerJoin(reviews, eq(reviews.id, reviewReports.reviewId))
      .innerJoin(businesses, eq(businesses.id, reviews.businessId))
      .where(inArray(reviewReports.status, ['open', 'under_review']))
      .orderBy(asc(reviewReports.createdAt))
      .limit(100);
  }

  async lockReport(id: string, tx: DbOrTx) {
    const [row] = await tx
      .select()
      .from(reviewReports)
      .where(eq(reviewReports.id, id))
      .for('update');
    return row;
  }

  /** Oculta a avaliação e encerra todas as denúncias abertas sobre ela. */
  async hide(reviewId: string, moderatorUserId: string, reason: string, tx: DbOrTx) {
    const at = new Date();
    await tx
      .update(reviews)
      .set({
        status: 'hidden',
        moderationReason: reason,
        moderatedByUserId: moderatorUserId,
        moderatedAt: at,
      })
      .where(eq(reviews.id, reviewId));
    await tx
      .update(reviewReports)
      .set({
        status: 'resolved',
        resolutionNotes: reason,
        reviewedByUserId: moderatorUserId,
        reviewedAt: at,
      })
      .where(
        and(
          eq(reviewReports.reviewId, reviewId),
          inArray(reviewReports.status, ['open', 'under_review']),
        ),
      );
  }

  async dismiss(reportId: string, moderatorUserId: string, reason: string, tx: DbOrTx) {
    await tx
      .update(reviewReports)
      .set({
        status: 'dismissed',
        resolutionNotes: reason,
        reviewedByUserId: moderatorUserId,
        reviewedAt: new Date(),
      })
      .where(eq(reviewReports.id, reportId));
  }
}
