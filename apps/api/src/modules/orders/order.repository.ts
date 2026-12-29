import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, inArray, isNull, lte, sql } from 'drizzle-orm';

import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import {
  businesses,
  businessMembers,
  cities,
  items,
  orderItems,
  orders,
  orderStatusHistory,
  user,
  userProfiles,
} from '../../database/schema/index.js';

export type OrderRow = typeof orders.$inferSelect;
export type CatalogRow = typeof items.$inferSelect;
type ItemRow = typeof orderItems.$inferSelect;

export type NewItem = Omit<typeof orderItems.$inferInsert, 'orderId'>;

@Injectable()
export class OrderRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(run: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(run);
  }

  async openBusiness(slug: string, db: DbOrTx = this.db) {
    const [row] = await db
      .select({ business: businesses, timezone: cities.timezone })
      .from(businesses)
      .innerJoin(cities, eq(cities.id, businesses.cityId))
      .where(
        and(
          eq(businesses.slug, slug),
          eq(businesses.claimState, 'claimed'),
          eq(businesses.moderationStatus, 'approved'),
          eq(cities.status, 'active'),
          isNull(businesses.deletedAt),
        ),
      );
    return row;
  }

  async contacts(
    businessIds: readonly string[],
  ): Promise<Map<string, { slug: string; whatsappPhone: string | null }>> {
    if (businessIds.length === 0) return new Map();
    const rows = await this.db
      .select({
        id: businesses.id,
        slug: businesses.slug,
        phone: businesses.phoneE164,
        whatsapp: businesses.whatsappEnabled,
      })
      .from(businesses)
      .where(inArray(businesses.id, [...businessIds]));
    return new Map(
      rows.map((row) => [
        row.id,
        { slug: row.slug, whatsappPhone: row.whatsapp ? row.phone : null },
      ]),
    );
  }

  /** Trava os itens pedidos, para o preço não mudar no meio do pedido. */
  lockItems(businessId: string, ids: readonly string[], tx: DbOrTx): Promise<CatalogRow[]> {
    return tx
      .select()
      .from(items)
      .where(
        and(
          eq(items.businessId, businessId),
          inArray(items.id, [...ids]),
          eq(items.action, 'order'),
          eq(items.status, 'published'),
          isNull(items.deletedAt),
        ),
      )
      .orderBy(asc(items.id))
      .for('update');
  }

  async customer(userId: string, db: DbOrTx) {
    const [row] = await db
      .select({
        name: user.name,
        displayName: userProfiles.displayName,
        phone: userProfiles.phoneE164,
      })
      .from(user)
      .leftJoin(userProfiles, eq(userProfiles.userId, user.id))
      .where(eq(user.id, userId));
    return row;
  }

  async managerIds(businessId: string, db: DbOrTx = this.db): Promise<string[]> {
    const rows = await db
      .select({ userId: businessMembers.userId })
      .from(businessMembers)
      .where(
        and(
          eq(businessMembers.businessId, businessId),
          eq(businessMembers.status, 'active'),
          inArray(businessMembers.role, ['owner', 'manager']),
        ),
      );
    return rows.map((row) => row.userId);
  }

  async byKey(customerUserId: string, key: string, db: DbOrTx) {
    const [row] = await db
      .select()
      .from(orders)
      .where(and(eq(orders.customerUserId, customerUserId), eq(orders.idempotencyKey, key)));
    return row;
  }

  async lock(id: string, tx: DbOrTx) {
    const [row] = await tx.select().from(orders).where(eq(orders.id, id)).for('update');
    return row;
  }

  async insert(
    values: typeof orders.$inferInsert,
    lines: readonly NewItem[],
    tx: DbOrTx,
  ): Promise<OrderRow> {
    const [row] = await tx.insert(orders).values(values).returning();
    if (!row) throw new Error('order insert returned no row');
    await tx.insert(orderItems).values(lines.map((line) => ({ ...line, orderId: row.id })));
    return row;
  }

  async update(
    row: OrderRow,
    changes: Partial<typeof orders.$inferInsert>,
    tx: DbOrTx,
  ): Promise<OrderRow> {
    const [updated] = await tx
      .update(orders)
      .set({ ...changes, version: row.version + 1, updatedAt: sql`now()` })
      .where(eq(orders.id, row.id))
      .returning();
    if (!updated) throw new Error('order update returned no row');
    return updated;
  }

  async history(values: typeof orderStatusHistory.$inferInsert, tx: DbOrTx) {
    await tx.insert(orderStatusHistory).values(values);
  }

  mine(customerUserId: string): Promise<OrderRow[]> {
    return this.db
      .select()
      .from(orders)
      .where(eq(orders.customerUserId, customerUserId))
      .orderBy(desc(orders.createdAt))
      .limit(100);
  }

  forBusiness(businessId: string): Promise<OrderRow[]> {
    return this.db
      .select()
      .from(orders)
      .where(eq(orders.businessId, businessId))
      .orderBy(desc(orders.createdAt))
      .limit(100);
  }

  async items(orderIds: readonly string[]): Promise<ItemRow[]> {
    if (orderIds.length === 0) return [];
    return this.db
      .select()
      .from(orderItems)
      .where(inArray(orderItems.orderId, [...orderIds]))
      .orderBy(asc(orderItems.itemNameSnapshot), asc(orderItems.id));
  }

  dueExpiry(now: Date, tx: DbOrTx): Promise<OrderRow[]> {
    return tx
      .select()
      .from(orders)
      .where(and(eq(orders.status, 'pending_provider'), lte(orders.expiresAt, now)))
      .limit(200)
      .for('update', { skipLocked: true });
  }
}
