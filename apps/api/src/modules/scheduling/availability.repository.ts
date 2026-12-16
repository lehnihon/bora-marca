import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, gt, isNull, sql } from 'drizzle-orm';

import type { CursorKey } from '../../common/cursor.js';
import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import { availabilityExceptions, availabilityRules } from '../../database/schema/index.js';

export type ExceptionValues = Omit<typeof availabilityExceptions.$inferInsert, 'id' | 'createdAt'>;

const rulesOf = (businessId: string, staffId: string | null) =>
  and(
    eq(availabilityRules.businessId, businessId),
    staffId
      ? eq(availabilityRules.staffMemberId, staffId)
      : isNull(availabilityRules.staffMemberId),
  );

@Injectable()
export class AvailabilityRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(run: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(run);
  }

  rules(businessId: string, staffId: string | null, db: DbOrTx = this.db) {
    return db
      .select()
      .from(availabilityRules)
      .where(rulesOf(businessId, staffId))
      .orderBy(asc(availabilityRules.weekday), asc(availabilityRules.startLocalTime));
  }

  async replaceRules(
    businessId: string,
    staffId: string | null,
    rows: (typeof availabilityRules.$inferInsert)[],
    db: DbOrTx,
  ): Promise<void> {
    await db.delete(availabilityRules).where(rulesOf(businessId, staffId));
    if (rows.length > 0) await db.insert(availabilityRules).values(rows);
  }

  /** Exceções que ainda não terminaram; devolve `limit + 1` linhas, por início. */
  pageExceptions(businessId: string, now: Date, limit: number, after: CursorKey | null) {
    const at = sql`date_trunc('milliseconds', ${availabilityExceptions.startsAt})`;
    return this.db
      .select()
      .from(availabilityExceptions)
      .where(
        and(
          eq(availabilityExceptions.businessId, businessId),
          gt(availabilityExceptions.endsAt, now),
          after
            ? sql`(${at}, ${availabilityExceptions.id}) > (${after.at.toISOString()}::timestamptz, ${after.id}::uuid)`
            : undefined,
        ),
      )
      .orderBy(asc(at), asc(availabilityExceptions.id))
      .limit(limit + 1);
  }

  async insertException(values: ExceptionValues, db: DbOrTx) {
    const [row] = await db.insert(availabilityExceptions).values(values).returning();
    if (!row) throw new Error('exception not inserted');
    return row;
  }

  async deleteException(businessId: string, exceptionId: string, db: DbOrTx) {
    const [row] = await db
      .delete(availabilityExceptions)
      .where(
        and(
          eq(availabilityExceptions.businessId, businessId),
          eq(availabilityExceptions.id, exceptionId),
        ),
      )
      .returning();
    return row;
  }
}
