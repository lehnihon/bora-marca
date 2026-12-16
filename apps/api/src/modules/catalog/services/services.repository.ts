import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, isNull, ne, sql } from 'drizzle-orm';

import type { CursorKey } from '../../../common/cursor.js';
import { DATABASE, type Database, type DbOrTx } from '../../../database/client.js';
import { businessCapabilities, categories, services } from '../../../database/schema/index.js';

export type ServiceValues = Omit<
  typeof services.$inferInsert,
  'id' | 'businessId' | 'createdAt' | 'updatedAt' | 'deletedAt'
>;

const columns = {
  id: services.id,
  name: services.name,
  description: services.description,
  categorySlug: categories.slug,
  bookingMode: services.bookingMode,
  fulfillmentMode: services.fulfillmentMode,
  priceType: services.priceType,
  priceMinMinor: services.priceMinMinor,
  priceMaxMinor: services.priceMaxMinor,
  priceNote: services.priceNote,
  durationMinutes: services.durationMinutes,
  status: services.status,
  createdAt: services.createdAt,
};

const live = (businessId: string) =>
  and(eq(services.businessId, businessId), isNull(services.deletedAt));

@Injectable()
export class ServicesRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(run: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(run);
  }

  /** Devolve `limit + 1` linhas, na ordem de cadastro. */
  page(businessId: string, limit: number, after: CursorKey | null) {
    const at = sql`date_trunc('milliseconds', ${services.createdAt})`;
    return this.db
      .select(columns)
      .from(services)
      .innerJoin(categories, eq(categories.id, services.categoryId))
      .where(
        and(
          live(businessId),
          after
            ? sql`(${at}, ${services.id}) > (${after.at.toISOString()}::timestamptz, ${after.id}::uuid)`
            : undefined,
        ),
      )
      .orderBy(asc(at), asc(services.id))
      .limit(limit + 1);
  }

  async find(businessId: string, serviceId: string, db: DbOrTx = this.db) {
    const [row] = await db
      .select(columns)
      .from(services)
      .innerJoin(categories, eq(categories.id, services.categoryId))
      .where(and(live(businessId), eq(services.id, serviceId)));
    return row;
  }

  async serviceCategoryId(slug: string, db: DbOrTx): Promise<string | undefined> {
    const [row] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(
          eq(categories.kind, 'service'),
          eq(categories.slug, slug),
          eq(categories.isActive, true),
          isNull(categories.deletedAt),
        ),
      );
    return row?.id;
  }

  async slugTaken(businessId: string, slug: string, exceptId: string | null, db: DbOrTx) {
    const [row] = await db
      .select({ id: services.id })
      .from(services)
      .where(
        and(
          live(businessId),
          eq(services.slug, slug),
          exceptId ? ne(services.id, exceptId) : undefined,
        ),
      );
    return Boolean(row);
  }

  async insert(businessId: string, values: ServiceValues, db: DbOrTx): Promise<string> {
    const [row] = await db
      .insert(services)
      .values({ ...values, businessId })
      .returning({ id: services.id });
    if (!row) throw new Error('service not inserted');
    return row.id;
  }

  async update(serviceId: string, values: ServiceValues, db: DbOrTx): Promise<void> {
    await db
      .update(services)
      .set({ ...values, updatedAt: new Date() })
      .where(eq(services.id, serviceId));
  }

  async archive(serviceId: string, db: DbOrTx): Promise<void> {
    const now = new Date();
    await db
      .update(services)
      .set({ status: 'archived', deletedAt: now, updatedAt: now })
      .where(eq(services.id, serviceId));
  }

  async addCapability(
    businessId: string,
    capability: 'scheduled_services' | 'on_demand_services',
    db: DbOrTx,
  ): Promise<void> {
    await db.insert(businessCapabilities).values({ businessId, capability }).onConflictDoNothing();
  }
}
