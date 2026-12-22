import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, inArray, isNotNull, lte, type SQL, sql } from 'drizzle-orm';

import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import {
  appointments,
  serviceRequests,
  trackingAccessGrants,
  trackingPoints,
  trackingSessions,
} from '../../database/schema/index.js';

export type SessionRow = typeof trackingSessions.$inferSelect;
export type TrackingSource = { appointmentId: string } | { serviceRequestId: string };

const of = (source: TrackingSource): SQL =>
  'appointmentId' in source
    ? eq(trackingSessions.appointmentId, source.appointmentId)
    : eq(trackingSessions.serviceRequestId, source.serviceRequestId);

@Injectable()
export class TrackingRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(work: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(work);
  }

  /** Uma sessão por origem: repetir não reabre nem duplica. */
  async insert(values: typeof trackingSessions.$inferInsert, tx: DbOrTx) {
    await tx.insert(trackingSessions).values(values).onConflictDoNothing();
  }

  async bySource(source: TrackingSource, db: DbOrTx = this.db): Promise<SessionRow | undefined> {
    const [row] = await db.select().from(trackingSessions).where(of(source));
    return row;
  }

  async find(id: string, db: DbOrTx = this.db): Promise<SessionRow | undefined> {
    const [row] = await db.select().from(trackingSessions).where(eq(trackingSessions.id, id));
    return row;
  }

  async lock(id: string, tx: DbOrTx): Promise<SessionRow | undefined> {
    const [row] = await tx
      .select()
      .from(trackingSessions)
      .where(eq(trackingSessions.id, id))
      .for('update');
    return row;
  }

  async endOpen(source: TrackingSource, values: Partial<SessionRow>, tx: DbOrTx) {
    await tx
      .update(trackingSessions)
      .set({ ...values, version: sql`${trackingSessions.version} + 1` })
      .where(and(of(source), inArray(trackingSessions.status, ['inactive', 'active'])));
  }

  async update(id: string, values: Partial<SessionRow>, tx: DbOrTx): Promise<SessionRow> {
    const [row] = await tx
      .update(trackingSessions)
      .set({ ...values, version: sql`${trackingSessions.version} + 1` })
      .where(eq(trackingSessions.id, id))
      .returning();
    if (!row) throw new Error('tracking session missing');
    return row;
  }

  async lastPoint(sessionId: string, db: DbOrTx = this.db) {
    const [row] = await db
      .select()
      .from(trackingPoints)
      .where(eq(trackingPoints.sessionId, sessionId))
      .orderBy(desc(trackingPoints.sequenceNo))
      .limit(1);
    return row;
  }

  async hasEvent(sessionId: string, clientEventId: string, tx: DbOrTx): Promise<boolean> {
    const rows = await tx
      .select({ id: trackingPoints.id })
      .from(trackingPoints)
      .where(
        and(
          eq(trackingPoints.sessionId, sessionId),
          eq(trackingPoints.clientEventId, clientEventId),
        ),
      );
    return rows.length > 0;
  }

  async addPoint(values: typeof trackingPoints.$inferInsert, tx: DbOrTx) {
    await tx.insert(trackingPoints).values(values);
  }

  /** Quem atende e quem contratou, para o aviso: só identificadores, nome do negócio e cidade. */
  async noticeFacts(row: SessionRow, tx: DbOrTx) {
    const table = row.appointmentId ? appointments : serviceRequests;
    const [facts] = await tx
      .select({
        customerUserId: table.customerUserId,
        businessName: table.businessNameSnapshot,
        cityId: table.cityId,
      })
      .from(table)
      .where(eq(table.id, row.appointmentId ?? row.serviceRequestId ?? ''));
    return facts;
  }

  async addGrant(values: typeof trackingAccessGrants.$inferInsert, tx: DbOrTx) {
    const [row] = await tx.insert(trackingAccessGrants).values(values).returning();
    if (!row) throw new Error('grant insert returned no row');
    return row;
  }

  async findGrant(id: string) {
    const [row] = await this.db
      .select()
      .from(trackingAccessGrants)
      .where(eq(trackingAccessGrants.id, id));
    return row;
  }

  overdue(now: Date, tx: DbOrTx): Promise<SessionRow[]> {
    return tx
      .select()
      .from(trackingSessions)
      .where(
        and(
          inArray(trackingSessions.status, ['inactive', 'active']),
          lte(trackingSessions.expiresAt, now),
        ),
      )
      .for('update', { skipLocked: true });
  }

  async purgePoints(now: Date, tx: DbOrTx) {
    await tx
      .delete(trackingPoints)
      .where(
        inArray(
          trackingPoints.sessionId,
          tx
            .select({ id: trackingSessions.id })
            .from(trackingSessions)
            .where(lte(trackingSessions.retentionUntil, now)),
        ),
      );
  }

  async purgeSessions(endedBefore: Date, tx: DbOrTx) {
    await tx
      .delete(trackingSessions)
      .where(and(isNotNull(trackingSessions.endedAt), lte(trackingSessions.endedAt, endedBefore)));
  }
}
