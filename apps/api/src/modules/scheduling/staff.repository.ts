import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, inArray, isNull, ne, sql } from 'drizzle-orm';

import type { CursorKey } from '../../common/cursor.js';
import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import { services, serviceStaff, staffMembers } from '../../database/schema/index.js';

export interface StaffValues {
  readonly displayName: string;
  readonly bio: string | null;
  readonly isActive: boolean;
  readonly userId: string | null;
}

const live = (businessId: string) =>
  and(eq(staffMembers.businessId, businessId), isNull(staffMembers.deletedAt));

@Injectable()
export class StaffRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(run: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(run);
  }

  /** Devolve `limit + 1` linhas, na ordem de cadastro. */
  page(businessId: string, limit: number, after: CursorKey | null) {
    const at = sql`date_trunc('milliseconds', ${staffMembers.createdAt})`;
    return this.db
      .select()
      .from(staffMembers)
      .where(
        and(
          live(businessId),
          after
            ? sql`(${at}, ${staffMembers.id}) > (${after.at.toISOString()}::timestamptz, ${after.id}::uuid)`
            : undefined,
        ),
      )
      .orderBy(asc(at), asc(staffMembers.id))
      .limit(limit + 1);
  }

  async find(businessId: string, staffId: string, db: DbOrTx = this.db) {
    const [row] = await db
      .select()
      .from(staffMembers)
      .where(and(live(businessId), eq(staffMembers.id, staffId)));
    return row;
  }

  async userLinked(businessId: string, userId: string, exceptId: string | null, db: DbOrTx) {
    const [row] = await db
      .select({ id: staffMembers.id })
      .from(staffMembers)
      .where(
        and(
          live(businessId),
          eq(staffMembers.userId, userId),
          exceptId ? ne(staffMembers.id, exceptId) : undefined,
        ),
      );
    return Boolean(row);
  }

  serviceLinks(staffIds: string[], db: DbOrTx = this.db) {
    if (staffIds.length === 0) return Promise.resolve([]);
    return db
      .select({ staffId: serviceStaff.staffMemberId, serviceId: serviceStaff.serviceId })
      .from(serviceStaff)
      .innerJoin(services, eq(services.id, serviceStaff.serviceId))
      .where(and(inArray(serviceStaff.staffMemberId, staffIds), isNull(services.deletedAt)))
      .orderBy(asc(serviceStaff.serviceId));
  }

  /** Quantos dos `ids` são serviços vivos do negócio. */
  async countServices(businessId: string, ids: string[], db: DbOrTx): Promise<number> {
    if (ids.length === 0) return 0;
    const rows = await db
      .select({ id: services.id })
      .from(services)
      .where(
        and(
          eq(services.businessId, businessId),
          isNull(services.deletedAt),
          inArray(services.id, ids),
        ),
      );
    return rows.length;
  }

  async insert(businessId: string, values: StaffValues, db: DbOrTx): Promise<string> {
    const [row] = await db
      .insert(staffMembers)
      .values({ ...values, businessId })
      .returning({ id: staffMembers.id });
    if (!row) throw new Error('staff not inserted');
    return row.id;
  }

  async update(staffId: string, values: StaffValues, db: DbOrTx): Promise<void> {
    await db
      .update(staffMembers)
      .set({ ...values, updatedAt: new Date() })
      .where(eq(staffMembers.id, staffId));
  }

  async replaceServices(staffId: string, serviceIds: string[], db: DbOrTx): Promise<void> {
    await db.delete(serviceStaff).where(eq(serviceStaff.staffMemberId, staffId));
    if (serviceIds.length === 0) return;
    await db
      .insert(serviceStaff)
      .values(serviceIds.map((serviceId) => ({ serviceId, staffMemberId: staffId })));
  }

  async remove(staffId: string, db: DbOrTx): Promise<void> {
    const now = new Date();
    await db
      .update(staffMembers)
      .set({ isActive: false, deletedAt: now, updatedAt: now })
      .where(eq(staffMembers.id, staffId));
  }
}
