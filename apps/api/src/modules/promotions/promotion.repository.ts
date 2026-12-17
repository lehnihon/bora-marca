import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, gt, inArray, isNull, lte, ne, sql } from 'drizzle-orm';

import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import {
  businesses,
  categories,
  cities,
  products,
  promotionPosts,
  promotionReports,
  services,
} from '../../database/schema/index.js';

export type PromotionRow = typeof promotionPosts.$inferSelect;

/** O que pode aparecer ao público: decidido na consulta, sem depender da tarefa de expiração. */
const visible = (now: Date) =>
  and(
    eq(promotionPosts.status, 'active'),
    lte(promotionPosts.startsAt, now),
    gt(promotionPosts.endsAt, now),
    eq(businesses.claimState, 'claimed'),
    eq(businesses.moderationStatus, 'approved'),
    isNull(businesses.deletedAt),
    eq(cities.status, 'active'),
    eq(categories.isActive, true),
    sql`(${promotionPosts.serviceId} is null or exists (select 1 from ${services}
      where ${services.id} = ${promotionPosts.serviceId}
        and ${services.status} = 'published' and ${services.deletedAt} is null))`,
    sql`(${promotionPosts.productId} is null or exists (select 1 from ${products}
      where ${products.id} = ${promotionPosts.productId}
        and ${products.status} = 'published' and ${products.deletedAt} is null))`,
  );

const publicColumns = {
  promotion: promotionPosts,
  businessName: businesses.name,
  businessSlug: businesses.slug,
  categoryName: categories.name,
  cityName: cities.name,
};

@Injectable()
export class PromotionRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(run: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(run);
  }

  private publicRows(db: DbOrTx = this.db) {
    return db
      .select(publicColumns)
      .from(promotionPosts)
      .innerJoin(businesses, eq(businesses.id, promotionPosts.businessId))
      .innerJoin(cities, eq(cities.id, promotionPosts.cityId))
      .innerJoin(categories, eq(categories.id, promotionPosts.categoryId));
  }

  /** Ordem que muda a cada dia e ignora o plano: pagos e gratuitos disputam igual. */
  home(citySlug: string, now: Date) {
    return this.publicRows()
      .where(and(visible(now), eq(cities.slug, citySlug)))
      .orderBy(sql`md5(${promotionPosts.id}::text || ${now.toISOString().slice(0, 10)})`)
      .limit(30);
  }

  async publicOne(id: string, now: Date, db: DbOrTx = this.db) {
    const [row] = await this.publicRows(db).where(and(visible(now), eq(promotionPosts.id, id)));
    return row;
  }

  /** Trava o negócio: duas publicações não passam juntas pelo limite. */
  async lockBusiness(businessId: string, tx: DbOrTx) {
    const [row] = await tx
      .select({ business: businesses, cityStatus: cities.status })
      .from(businesses)
      .innerJoin(cities, eq(cities.id, businesses.cityId))
      .where(eq(businesses.id, businessId))
      .for('update', { of: businesses });
    return row;
  }

  async activeCount(businessId: string, except: string | null, now: Date, tx: DbOrTx) {
    const [row] = await tx
      .select({ total: sql<number>`count(*)::int` })
      .from(promotionPosts)
      .where(
        and(
          eq(promotionPosts.businessId, businessId),
          eq(promotionPosts.status, 'active'),
          gt(promotionPosts.endsAt, now),
          except ? ne(promotionPosts.id, except) : undefined,
        ),
      );
    return row?.total ?? 0;
  }

  async byKey(userId: string, key: string, tx: DbOrTx) {
    const [row] = await tx
      .select()
      .from(promotionPosts)
      .where(
        and(eq(promotionPosts.createdByUserId, userId), eq(promotionPosts.idempotencyKey, key)),
      );
    return row;
  }

  /** Item publicado do próprio negócio, de onde vem a categoria. */
  async item(kind: 'service' | 'product', id: string, businessId: string, tx: DbOrTx) {
    const table = kind === 'service' ? services : products;
    const [row] = await tx
      .select({ categoryId: table.categoryId })
      .from(table)
      .innerJoin(categories, eq(categories.id, table.categoryId))
      .where(
        and(
          eq(table.id, id),
          eq(table.businessId, businessId),
          eq(table.status, 'published'),
          isNull(table.deletedAt),
          eq(categories.isActive, true),
        ),
      );
    return row;
  }

  async category(slug: string, tx: DbOrTx) {
    const [row] = await tx
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(
          eq(categories.slug, slug),
          eq(categories.kind, 'service'),
          eq(categories.isActive, true),
          isNull(categories.deletedAt),
        ),
      );
    return row;
  }

  async insert(values: typeof promotionPosts.$inferInsert, tx: DbOrTx): Promise<PromotionRow> {
    const [row] = await tx.insert(promotionPosts).values(values).returning();
    if (!row) throw new Error('promotion not inserted');
    return row;
  }

  async update(
    row: PromotionRow,
    values: Partial<typeof promotionPosts.$inferInsert>,
    tx: DbOrTx,
  ): Promise<PromotionRow> {
    const [updated] = await tx
      .update(promotionPosts)
      .set({ ...values, version: row.version + 1, updatedAt: new Date() })
      .where(eq(promotionPosts.id, row.id))
      .returning();
    if (!updated) throw new Error('promotion not updated');
    return updated;
  }

  async lock(id: string, tx: DbOrTx) {
    const [row] = await tx
      .select()
      .from(promotionPosts)
      .where(eq(promotionPosts.id, id))
      .for('update');
    return row;
  }

  ofBusiness(businessId: string, ids?: string[]) {
    return this.db
      .select({ promotion: promotionPosts, categoryName: categories.name })
      .from(promotionPosts)
      .innerJoin(categories, eq(categories.id, promotionPosts.categoryId))
      .where(
        and(
          eq(promotionPosts.businessId, businessId),
          ids ? inArray(promotionPosts.id, ids) : undefined,
        ),
      )
      .orderBy(desc(promotionPosts.createdAt))
      .limit(50);
  }

  async expire(now: Date): Promise<void> {
    await this.db
      .update(promotionPosts)
      .set({ status: 'expired', updatedAt: now })
      .where(
        and(inArray(promotionPosts.status, ['active', 'paused']), lte(promotionPosts.endsAt, now)),
      );
  }

  async report(values: typeof promotionReports.$inferInsert, tx: DbOrTx) {
    const [row] = await tx
      .insert(promotionReports)
      .values(values)
      .onConflictDoNothing()
      .returning({ id: promotionReports.id });
    return row;
  }

  openReports() {
    return this.db
      .select({
        report: promotionReports,
        promotion: promotionPosts,
        businessName: businesses.name,
      })
      .from(promotionReports)
      .innerJoin(promotionPosts, eq(promotionPosts.id, promotionReports.promotionPostId))
      .innerJoin(businesses, eq(businesses.id, promotionPosts.businessId))
      .where(inArray(promotionReports.status, ['open', 'under_review']))
      .orderBy(asc(promotionReports.createdAt))
      .limit(100);
  }

  async lockReport(id: string, tx: DbOrTx) {
    const [row] = await tx
      .select()
      .from(promotionReports)
      .where(eq(promotionReports.id, id))
      .for('update');
    return row;
  }

  /** Pausar ou remover encerra todas as denúncias da mesma promoção. */
  async closeReports(
    where: { id: string } | { promotionPostId: string },
    values: Partial<typeof promotionReports.$inferInsert>,
    tx: DbOrTx,
  ): Promise<void> {
    await tx
      .update(promotionReports)
      .set({ ...values, updatedAt: new Date() })
      .where(
        and(
          'id' in where
            ? eq(promotionReports.id, where.id)
            : eq(promotionReports.promotionPostId, where.promotionPostId),
          inArray(promotionReports.status, ['open', 'under_review']),
        ),
      );
  }
}
