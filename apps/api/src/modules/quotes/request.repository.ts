import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, inArray, isNull, lte, sql, gt, isNotNull } from 'drizzle-orm';

import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import {
  businesses,
  businessMembers,
  businessQuoteCategories,
  categories,
  cities,
  quotes,
  quoteStatusHistory,
  serviceRequests,
  serviceRequestStatusHistory,
  services,
  user,
  userProfiles,
} from '../../database/schema/index.js';

export type RequestRow = typeof serviceRequests.$inferSelect;
export type QuoteRow = typeof quotes.$inferSelect;

const pendingFanOut = (now: Date) =>
  and(
    isNotNull(serviceRequests.fanOutNeighborhoodId),
    isNull(serviceRequests.fannedOutAt),
    inArray(serviceRequests.status, ['submitted', 'viewed', 'quoted']),
    gt(serviceRequests.expiresAt, now),
  );

@Injectable()
export class RequestRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(run: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(run);
  }

  /** Negócio que recebe pedidos: com responsável, aprovado e em cidade ativa. */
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

  /** Categorias declaradas para orçamento e as dos serviços sob demanda publicados. */
  async offered(businessId: string, db: DbOrTx = this.db) {
    const onDemand = await db
      .select()
      .from(services)
      .where(
        and(
          eq(services.businessId, businessId),
          eq(services.bookingMode, 'on_demand'),
          eq(services.status, 'published'),
          isNull(services.deletedAt),
        ),
      )
      .orderBy(asc(services.name));
    const declared = await db
      .select({ id: businessQuoteCategories.categoryId })
      .from(businessQuoteCategories)
      .where(
        and(
          eq(businessQuoteCategories.businessId, businessId),
          eq(businessQuoteCategories.isActive, true),
        ),
      );
    const ids = [...new Set([...declared.map((r) => r.id), ...onDemand.map((r) => r.categoryId)])];
    const found = ids.length
      ? await db
          .select()
          .from(categories)
          .where(and(inArray(categories.id, ids), eq(categories.kind, 'service')))
          .orderBy(asc(categories.name))
      : [];
    return { categories: found, services: onDemand };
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

  /** `owner`/`manager` ativos: são quem responde pedidos. */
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
      .from(serviceRequests)
      .where(
        and(
          eq(serviceRequests.customerUserId, customerUserId),
          eq(serviceRequests.idempotencyKey, key),
        ),
      );
    return row;
  }

  async find(id: string, db: DbOrTx = this.db) {
    const [row] = await db.select().from(serviceRequests).where(eq(serviceRequests.id, id));
    return row;
  }

  /** Toda mudança passa por aqui: serializa as duas partes sobre o mesmo pedido. */
  async lock(id: string, tx: DbOrTx) {
    const [row] = await tx
      .select()
      .from(serviceRequests)
      .where(eq(serviceRequests.id, id))
      .for('update');
    return row;
  }

  /** Pedidos abertos ainda respondíveis cujos convites não terminaram de sair. */
  async pendingFanOut(now: Date): Promise<string[]> {
    const rows = await this.db
      .select({ id: serviceRequests.id })
      .from(serviceRequests)
      .where(pendingFanOut(now))
      .orderBy(asc(serviceRequests.createdAt))
      .limit(50);
    return rows.map((row) => row.id);
  }

  /** Um worker por pedido; quem chegar depois segue sem esperar. */
  async lockFanOut(id: string, now: Date, tx: DbOrTx): Promise<RequestRow | undefined> {
    const [row] = await tx
      .select()
      .from(serviceRequests)
      .where(and(eq(serviceRequests.id, id), pendingFanOut(now)))
      .for('update', { skipLocked: true });
    return row;
  }

  async insert(values: typeof serviceRequests.$inferInsert, tx: DbOrTx): Promise<RequestRow> {
    const [row] = await tx.insert(serviceRequests).values(values).returning();
    if (!row) throw new Error('request insert returned no row');
    return row;
  }

  async update(
    row: RequestRow,
    changes: Partial<typeof serviceRequests.$inferInsert>,
    tx: DbOrTx,
  ): Promise<RequestRow> {
    const [updated] = await tx
      .update(serviceRequests)
      .set({ ...changes, version: row.version + 1, updatedAt: sql`now()` })
      .where(eq(serviceRequests.id, row.id))
      .returning();
    if (!updated) throw new Error('request update returned no row');
    return updated;
  }

  async history(values: typeof serviceRequestStatusHistory.$inferInsert, tx: DbOrTx) {
    await tx.insert(serviceRequestStatusHistory).values(values);
  }

  mine(customerUserId: string): Promise<RequestRow[]> {
    return this.db
      .select()
      .from(serviceRequests)
      .where(eq(serviceRequests.customerUserId, customerUserId))
      .orderBy(desc(serviceRequests.createdAt))
      .limit(100);
  }

  forBusiness(businessId: string): Promise<RequestRow[]> {
    return this.db
      .select()
      .from(serviceRequests)
      .where(eq(serviceRequests.businessId, businessId))
      .orderBy(desc(serviceRequests.createdAt))
      .limit(100);
  }

  quotesOf(requestIds: readonly string[], db: DbOrTx = this.db): Promise<QuoteRow[]> {
    if (requestIds.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(quotes)
      .where(inArray(quotes.serviceRequestId, [...requestIds]))
      .orderBy(desc(quotes.quoteVersion));
  }

  async businessNames(ids: readonly string[]) {
    if (ids.length === 0) return new Map<string, { name: string; slug: string }>();
    const rows = await this.db
      .select({ id: businesses.id, name: businesses.name, slug: businesses.slug })
      .from(businesses)
      .where(inArray(businesses.id, [...ids]));
    return new Map(rows.map((row) => [row.id, row]));
  }

  async categorySlugs(ids: readonly string[]) {
    if (ids.length === 0) return new Map<string, string>();
    const rows = await this.db
      .select({ id: categories.id, slug: categories.slug })
      .from(categories)
      .where(inArray(categories.id, [...ids]));
    return new Map(rows.map((row) => [row.id, row.slug]));
  }

  async quoteByKey(requestId: string, businessId: string, key: string, tx: DbOrTx) {
    const [row] = await tx
      .select()
      .from(quotes)
      .where(
        and(
          eq(quotes.serviceRequestId, requestId),
          eq(quotes.businessId, businessId),
          eq(quotes.idempotencyKey, key),
        ),
      );
    return row;
  }

  async insertQuote(values: typeof quotes.$inferInsert, tx: DbOrTx): Promise<QuoteRow> {
    const [row] = await tx.insert(quotes).values(values).returning();
    if (!row) throw new Error('quote insert returned no row');
    await tx
      .insert(quoteStatusHistory)
      .values({ quoteId: row.id, toStatus: 'sent', changedByUserId: row.createdByUserId });
    return row;
  }

  /** Encerra as propostas em aberto do pedido (todas, ou só uma) e registra o histórico. */
  async closeQuotes(
    requestId: string,
    to: 'accepted' | 'rejected' | 'withdrawn' | 'superseded' | 'expired',
    changedByUserId: string | null,
    tx: DbOrTx,
    only?: string,
    businessId?: string,
  ): Promise<number> {
    const rows = await tx
      .update(quotes)
      .set({ status: to, updatedAt: sql`now()` })
      .where(
        and(
          eq(quotes.serviceRequestId, requestId),
          eq(quotes.status, 'sent'),
          only ? eq(quotes.id, only) : undefined,
          businessId ? eq(quotes.businessId, businessId) : undefined,
        ),
      )
      .returning({ id: quotes.id });
    if (rows.length > 0) {
      await tx.insert(quoteStatusHistory).values(
        rows.map((row) => ({
          quoteId: row.id,
          fromStatus: 'sent' as const,
          toStatus: to,
          changedByUserId,
        })),
      );
    }
    return rows.length;
  }

  overdueQuotes(now: Date, tx: DbOrTx) {
    return tx
      .select({ id: quotes.id, requestId: quotes.serviceRequestId })
      .from(quotes)
      .where(and(eq(quotes.status, 'sent'), lte(quotes.validUntil, now)))
      .limit(200);
  }

  dueExpiry(now: Date, tx: DbOrTx): Promise<RequestRow[]> {
    return tx
      .select()
      .from(serviceRequests)
      .where(
        and(
          inArray(serviceRequests.status, ['submitted', 'viewed', 'quoted']),
          lte(serviceRequests.expiresAt, now),
        ),
      )
      .limit(200)
      .for('update', { skipLocked: true });
  }
}
