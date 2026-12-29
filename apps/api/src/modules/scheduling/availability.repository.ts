import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, gt, inArray, isNull, sql } from 'drizzle-orm';

import type { CursorKey } from '../../common/cursor.js';
import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import {
  appointments,
  availabilityExceptions,
  availabilityRules,
  businesses,
  items,
} from '../../database/schema/index.js';
import { BUSY } from './bookings/lifecycle.js';

type ExceptionValues = Omit<typeof availabilityExceptions.$inferInsert, 'id' | 'createdAt'>;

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

  /** Reservas que ainda vão acontecer, para avisar quem muda o expediente. */
  upcoming(businessId: string, now: Date, db: DbOrTx) {
    return db
      .select()
      .from(appointments)
      .where(
        and(
          eq(appointments.businessId, businessId),
          inArray(appointments.status, [...BUSY]),
          gt(appointments.endsAt, now),
        ),
      );
  }

  /** Profissionais com horário próprio. */
  async staffWithRules(businessId: string, db: DbOrTx): Promise<Set<string>> {
    const rows = await db
      .selectDistinct({ staffId: availabilityRules.staffMemberId })
      .from(availabilityRules)
      .where(eq(availabilityRules.businessId, businessId));
    return new Set(rows.flatMap((row) => (row.staffId ? [row.staffId] : [])));
  }

  /** O que o negócio tem para receber marcação. */
  async readiness(businessId: string) {
    const [business] = await this.db
      .select({
        enabled: businesses.bookingEnabled,
        minNoticeMinutes: businesses.bookingMinNoticeMinutes,
      })
      .from(businesses)
      .where(eq(businesses.id, businessId));
    const [item] = await this.db
      .select({ id: items.id })
      .from(items)
      .where(
        and(
          eq(items.businessId, businessId),
          inArray(items.action, ['book', 'order']),
          eq(items.status, 'published'),
          isNull(items.deletedAt),
        ),
      )
      .limit(1);
    const [rule] = await this.db
      .select({ id: availabilityRules.id })
      .from(availabilityRules)
      .where(eq(availabilityRules.businessId, businessId))
      .limit(1);
    return { business, hasItem: Boolean(item), hasHours: Boolean(rule) };
  }

  async setMinNotice(businessId: string, minutes: number, db: DbOrTx): Promise<void> {
    await db
      .update(businesses)
      .set({ bookingMinNoticeMinutes: minutes, updatedAt: new Date() })
      .where(eq(businesses.id, businessId));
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
