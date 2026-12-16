import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, inArray, isNull, lte, notInArray, sql } from 'drizzle-orm';

import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import {
  businesses,
  businessMembers,
  cities,
  orderItemOptions,
  orderItems,
  orders,
  orderStatusHistory,
  productOptionGroups,
  productOptions,
  products,
  user,
  userProfiles,
} from '../../database/schema/index.js';

export type OrderRow = typeof orders.$inferSelect;
export type ProductRow = typeof products.$inferSelect;
export type ItemRow = typeof orderItems.$inferSelect;

export interface NewItem {
  readonly item: Omit<typeof orderItems.$inferInsert, 'orderId'>;
  readonly options: Omit<typeof orderItemOptions.$inferInsert, 'orderItemId'>[];
}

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

  published(businessId: string): Promise<ProductRow[]> {
    return this.db
      .select()
      .from(products)
      .where(
        and(
          eq(products.businessId, businessId),
          eq(products.status, 'published'),
          eq(products.isAvailable, true),
          isNull(products.deletedAt),
        ),
      )
      .orderBy(asc(products.name), asc(products.id))
      .limit(100);
  }

  /** Trava os produtos pedidos: a capacidade do dia é contada sem corrida. */
  lockProducts(businessId: string, ids: readonly string[], tx: DbOrTx): Promise<ProductRow[]> {
    return tx
      .select()
      .from(products)
      .where(
        and(
          eq(products.businessId, businessId),
          inArray(products.id, [...ids]),
          eq(products.status, 'published'),
          eq(products.isAvailable, true),
          isNull(products.deletedAt),
        ),
      )
      .orderBy(asc(products.id))
      .for('update');
  }

  /** Grupos e opções vigentes dos produtos. */
  async choices(productIds: readonly string[], db: DbOrTx = this.db) {
    if (productIds.length === 0) return { groups: [], options: [] };
    const groups = await db
      .select()
      .from(productOptionGroups)
      .where(
        and(
          inArray(productOptionGroups.productId, [...productIds]),
          isNull(productOptionGroups.deletedAt),
        ),
      )
      .orderBy(asc(productOptionGroups.sortOrder));
    const options = groups.length
      ? await db
          .select()
          .from(productOptions)
          .where(
            and(
              inArray(
                productOptions.groupId,
                groups.map((group) => group.id),
              ),
              eq(productOptions.isAvailable, true),
              isNull(productOptions.deletedAt),
            ),
          )
          .orderBy(asc(productOptions.sortOrder))
      : [];
    return { groups, options };
  }

  /** Unidades já pedidas do produto para o mesmo dia local, sem contar o que foi desfeito. */
  async booked(productId: string, localDay: string, timeZone: string, tx: DbOrTx) {
    const [row] = await tx
      .select({ total: sql<number>`coalesce(sum(${orderItems.quantity}), 0)::int` })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(
        and(
          eq(orderItems.productId, productId),
          notInArray(orders.status, ['rejected', 'cancelled', 'expired']),
          sql`(${orders.requestedFulfillmentAt} AT TIME ZONE ${timeZone})::date = ${localDay}::date`,
        ),
      );
    return row?.total ?? 0;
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
    items: readonly NewItem[],
    tx: DbOrTx,
  ): Promise<OrderRow> {
    const [row] = await tx.insert(orders).values(values).returning();
    if (!row) throw new Error('order insert returned no row');
    for (const { item, options } of items) {
      const [created] = await tx
        .insert(orderItems)
        .values({ ...item, orderId: row.id })
        .returning();
      if (!created) throw new Error('order item insert returned no row');
      if (options.length > 0) {
        await tx
          .insert(orderItemOptions)
          .values(options.map((option) => ({ ...option, orderItemId: created.id })));
      }
    }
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

  async items(orderIds: readonly string[]) {
    if (orderIds.length === 0) return { items: [], options: [] };
    const items = await this.db
      .select()
      .from(orderItems)
      .where(inArray(orderItems.orderId, [...orderIds]))
      .orderBy(asc(orderItems.productNameSnapshot), asc(orderItems.id));
    const options = await this.db
      .select()
      .from(orderItemOptions)
      .where(
        inArray(
          orderItemOptions.orderItemId,
          items.map((item) => item.id),
        ),
      )
      .orderBy(asc(orderItemOptions.optionNameSnapshot));
    return { items, options };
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
