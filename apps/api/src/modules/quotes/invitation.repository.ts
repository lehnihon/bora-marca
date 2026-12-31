import { Inject, Injectable } from '@nestjs/common';
import {
  asc,
  and,
  desc,
  eq,
  exists,
  inArray,
  isNull,
  lte,
  ne,
  notExists,
  or,
  sql,
} from 'drizzle-orm';

import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import {
  businesses,
  businessLeadPreferences,
  businessMembers,
  businessQuoteCategories,
  businessServiceAreas,
  categories,
  cities,
  invitationStatusHistory,
  neighborhoods,
  serviceRequestInvitations,
  serviceRequests,
  items,
} from '../../database/schema/index.js';

export type InvitationRow = typeof serviceRequestInvitations.$inferSelect;
type InvitationStatus = InvitationRow['status'];

const OPEN: InvitationStatus[] = ['invited', 'viewed', 'quoted'];
const CLOSABLE: InvitationStatus[] = [...OPEN, 'scheduled'];

@Injectable()
export class InvitationRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async city(slug: string, db: DbOrTx) {
    const [row] = await db
      .select()
      .from(cities)
      .where(and(eq(cities.slug, slug), eq(cities.status, 'active')));
    return row;
  }

  async neighborhood(cityId: string, slug: string, db: DbOrTx) {
    const [row] = await db
      .select()
      .from(neighborhoods)
      .where(
        and(
          eq(neighborhoods.cityId, cityId),
          eq(neighborhoods.slug, slug),
          eq(neighborhoods.isActive, true),
        ),
      );
    return row;
  }

  async neighborhoodById(id: string, db: DbOrTx) {
    const [row] = await db.select().from(neighborhoods).where(eq(neighborhoods.id, id));
    return row;
  }

  async invitedIds(requestId: string, db: DbOrTx): Promise<Set<string>> {
    const rows = await db
      .select({ businessId: serviceRequestInvitations.businessId })
      .from(serviceRequestInvitations)
      .where(eq(serviceRequestInvitations.serviceRequestId, requestId));
    return new Set(rows.map((row) => row.businessId));
  }

  serviceCategories(db: DbOrTx = this.db) {
    return db
      .select()
      .from(categories)
      .where(
        and(
          eq(categories.kind, 'item'),
          eq(categories.isActive, true),
          isNull(categories.deletedAt),
        ),
      );
  }

  /**
   * Estado da liberação dos convites por pedido, sem identificar negócios: `releaseAt` é o primeiro horário em que
   * convites ainda agendados serão liberados; `null` quando todos já foram. Pedido sem convites não aparece.
   */
  async releases(requestIds: readonly string[], db: DbOrTx = this.db) {
    if (requestIds.length === 0) return new Map<string, Date | null>();
    const rows = await db
      .select({
        requestId: serviceRequestInvitations.serviceRequestId,
        releaseAt: sql<Date | null>`min(${serviceRequestInvitations.availableAt}) filter (where ${serviceRequestInvitations.status} = 'scheduled')`,
      })
      .from(serviceRequestInvitations)
      .where(inArray(serviceRequestInvitations.serviceRequestId, [...requestIds]))
      .groupBy(serviceRequestInvitations.serviceRequestId);
    return new Map(
      rows.map((row) => [row.requestId, row.releaseAt ? new Date(row.releaseAt) : null]),
    );
  }

  /**
   * Quem pode receber: aprovado e com responsável na cidade, com orçamento declarado ou serviço sob demanda na
   * categoria (ou abaixo dela), sem opt-out e que não seja do próprio cliente. Sem limite de quantidade.
   */
  eligible(
    cityId: string,
    categoryIds: string[],
    optOutIds: string[],
    customerUserId: string,
    db: DbOrTx,
  ) {
    return db
      .select({ id: businesses.id, name: businesses.name })
      .from(businesses)
      .where(
        and(
          eq(businesses.cityId, cityId),
          eq(businesses.claimState, 'claimed'),
          eq(businesses.moderationStatus, 'approved'),
          isNull(businesses.deletedAt),
          isNull(businesses.publicSourceOptOutAt),
          or(
            exists(
              db
                .select({ one: sql`1` })
                .from(businessQuoteCategories)
                .where(
                  and(
                    eq(businessQuoteCategories.businessId, businesses.id),
                    eq(businessQuoteCategories.isActive, true),
                    inArray(businessQuoteCategories.categoryId, categoryIds),
                  ),
                ),
            ),
            exists(
              db
                .select({ one: sql`1` })
                .from(items)
                .where(
                  and(
                    eq(items.businessId, businesses.id),
                    inArray(items.action, ['quote', 'book']),
                    eq(items.status, 'published'),
                    isNull(items.deletedAt),
                    inArray(items.categoryId, categoryIds),
                  ),
                ),
            ),
          ),
          notExists(
            db
              .select({ one: sql`1` })
              .from(businessLeadPreferences)
              .where(
                and(
                  eq(businessLeadPreferences.businessId, businesses.id),
                  eq(businessLeadPreferences.isEnabled, false),
                  inArray(businessLeadPreferences.categoryId, optOutIds),
                ),
              ),
          ),
          notExists(
            db
              .select({ one: sql`1` })
              .from(businessMembers)
              .where(
                and(
                  eq(businessMembers.businessId, businesses.id),
                  eq(businessMembers.userId, customerUserId),
                ),
              ),
          ),
        ),
      );
  }

  areas(businessIds: string[], db: DbOrTx) {
    if (businessIds.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(businessServiceAreas)
      .where(
        and(
          inArray(businessServiceAreas.businessId, businessIds),
          isNull(businessServiceAreas.deletedAt),
        ),
      );
  }

  async invite(
    requestId: string,
    invitations: readonly Pick<
      typeof serviceRequestInvitations.$inferInsert,
      'businessId' | 'wave' | 'status' | 'availableAt'
    >[],
    tx: DbOrTx,
  ): Promise<void> {
    if (invitations.length === 0) return;
    const rows = await tx
      .insert(serviceRequestInvitations)
      .values(invitations.map((item) => ({ ...item, serviceRequestId: requestId })))
      .onConflictDoNothing()
      .returning();
    if (rows.length === 0) return;
    await tx
      .insert(invitationStatusHistory)
      .values(rows.map((row) => ({ invitationId: row.id, toStatus: row.status })));
  }

  /** Convites da onda padrão cuja hora chegou, travados para um único liberador. */
  due(now: Date, tx: DbOrTx) {
    return tx
      .select()
      .from(serviceRequestInvitations)
      .where(
        and(
          eq(serviceRequestInvitations.status, 'scheduled'),
          lte(serviceRequestInvitations.availableAt, now),
        ),
      )
      .limit(500)
      .for('update', { skipLocked: true });
  }

  async find(requestId: string, businessId: string, db: DbOrTx = this.db) {
    const [row] = await db
      .select()
      .from(serviceRequestInvitations)
      .where(
        and(
          eq(serviceRequestInvitations.serviceRequestId, requestId),
          eq(serviceRequestInvitations.businessId, businessId),
        ),
      );
    return row;
  }

  /** Convites ainda respondíveis de um negócio, com o pedido. */
  openFor(businessId: string) {
    return this.db
      .select({ request: serviceRequests })
      .from(serviceRequestInvitations)
      .innerJoin(
        serviceRequests,
        eq(serviceRequests.id, serviceRequestInvitations.serviceRequestId),
      )
      .where(
        and(
          eq(serviceRequestInvitations.businessId, businessId),
          inArray(serviceRequestInvitations.status, OPEN),
          inArray(serviceRequests.status, ['submitted', 'viewed', 'quoted']),
        ),
      )
      .orderBy(desc(serviceRequests.createdAt))
      .limit(100);
  }

  async move(row: InvitationRow, to: InvitationStatus, actorId: string | null, tx: DbOrTx) {
    if (row.status === to) return;
    await tx
      .update(serviceRequestInvitations)
      .set({ status: to, updatedAt: sql`now()` })
      .where(eq(serviceRequestInvitations.id, row.id));
    await tx.insert(invitationStatusHistory).values({
      invitationId: row.id,
      fromStatus: row.status,
      toStatus: to,
      changedByUserId: actorId,
    });
  }

  /** Encerra os convites ainda abertos do pedido, menos o do negócio escolhido. */
  async close(
    requestId: string,
    to: 'cancelled' | 'expired',
    actorId: string | null,
    tx: DbOrTx,
    keep?: string,
  ): Promise<void> {
    const rows = await tx
      .select()
      .from(serviceRequestInvitations)
      .where(
        and(
          eq(serviceRequestInvitations.serviceRequestId, requestId),
          inArray(serviceRequestInvitations.status, CLOSABLE),
          keep ? ne(serviceRequestInvitations.businessId, keep) : undefined,
        ),
      );
    for (const row of rows) await this.move(row, to, actorId, tx);
  }

  /** Categorias que o negócio orça, com a preferência; sem registro, está ligada. */
  async preferences(businessId: string) {
    return this.db
      .select({
        categorySlug: categories.slug,
        categoryName: categories.name,
        enabled: sql<boolean>`coalesce(${businessLeadPreferences.isEnabled}, true)`,
      })
      .from(businessQuoteCategories)
      .innerJoin(categories, eq(categories.id, businessQuoteCategories.categoryId))
      .leftJoin(
        businessLeadPreferences,
        and(
          eq(businessLeadPreferences.businessId, businessQuoteCategories.businessId),
          eq(businessLeadPreferences.categoryId, businessQuoteCategories.categoryId),
        ),
      )
      .where(
        and(
          eq(businessQuoteCategories.businessId, businessId),
          eq(businessQuoteCategories.isActive, true),
          isNull(categories.deletedAt),
        ),
      )
      .orderBy(asc(categories.name));
  }

  async setPreference(businessId: string, categoryId: string, isEnabled: boolean): Promise<void> {
    await this.db
      .insert(businessLeadPreferences)
      .values({ businessId, categoryId, isEnabled })
      .onConflictDoUpdate({
        target: [businessLeadPreferences.businessId, businessLeadPreferences.categoryId],
        set: { isEnabled, updatedAt: sql`now()` },
      });
  }
}
