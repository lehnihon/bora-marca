import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, isNull, ne, sql } from 'drizzle-orm';

import type { CursorKey } from '../../../common/cursor.js';
import { DATABASE, type Database, type DbOrTx } from '../../../database/client.js';
import { businessCapabilities, categories, items } from '../../../database/schema/index.js';

export type ItemValues = Omit<
  typeof items.$inferInsert,
  'id' | 'businessId' | 'createdAt' | 'updatedAt' | 'deletedAt'
>;

const columns = {
  id: items.id,
  name: items.name,
  description: items.description,
  categorySlug: categories.slug,
  action: items.action,
  fulfillmentMode: items.fulfillmentMode,
  priceType: items.priceType,
  priceMinMinor: items.priceMinMinor,
  priceMaxMinor: items.priceMaxMinor,
  priceNote: items.priceNote,
  durationMinutes: items.durationMinutes,
  status: items.status,
  createdAt: items.createdAt,
};

const live = (businessId: string) => and(eq(items.businessId, businessId), isNull(items.deletedAt));

@Injectable()
export class ItemsRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(run: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(run);
  }

  /** Devolve `limit + 1` linhas, na ordem de cadastro. */
  page(businessId: string, limit: number, after: CursorKey | null) {
    const at = sql`date_trunc('milliseconds', ${items.createdAt})`;
    return this.db
      .select(columns)
      .from(items)
      .innerJoin(categories, eq(categories.id, items.categoryId))
      .where(
        and(
          live(businessId),
          after
            ? sql`(${at}, ${items.id}) > (${after.at.toISOString()}::timestamptz, ${after.id}::uuid)`
            : undefined,
        ),
      )
      .orderBy(asc(at), asc(items.id))
      .limit(limit + 1);
  }

  async find(businessId: string, itemId: string, db: DbOrTx = this.db) {
    const [row] = await db
      .select(columns)
      .from(items)
      .innerJoin(categories, eq(categories.id, items.categoryId))
      .where(and(live(businessId), eq(items.id, itemId)));
    return row;
  }

  async itemCategoryId(slug: string, db: DbOrTx): Promise<string | undefined> {
    const [row] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(
          eq(categories.kind, 'item'),
          eq(categories.slug, slug),
          eq(categories.isActive, true),
          isNull(categories.deletedAt),
        ),
      );
    return row?.id;
  }

  async slugTaken(businessId: string, slug: string, exceptId: string | null, db: DbOrTx) {
    const [row] = await db
      .select({ id: items.id })
      .from(items)
      .where(
        and(live(businessId), eq(items.slug, slug), exceptId ? ne(items.id, exceptId) : undefined),
      );
    return Boolean(row);
  }

  async insert(businessId: string, values: ItemValues, db: DbOrTx): Promise<string> {
    const [row] = await db
      .insert(items)
      .values({ ...values, businessId })
      .returning({ id: items.id });
    if (!row) throw new Error('item not inserted');
    return row.id;
  }

  async update(itemId: string, values: ItemValues, db: DbOrTx): Promise<void> {
    await db
      .update(items)
      .set({ ...values, updatedAt: new Date() })
      .where(eq(items.id, itemId));
  }

  async archive(itemId: string, db: DbOrTx): Promise<void> {
    const now = new Date();
    await db
      .update(items)
      .set({ status: 'archived', deletedAt: now, updatedAt: now })
      .where(eq(items.id, itemId));
  }

  async addCapability(
    businessId: string,
    capability: 'scheduled_services' | 'on_demand_services' | 'products',
    db: DbOrTx,
  ): Promise<void> {
    await db.insert(businessCapabilities).values({ businessId, capability }).onConflictDoNothing();
  }
}
