import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, exists, inArray, isNull, ne, notExists, or, sql } from 'drizzle-orm';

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
  services,
} from '../../database/schema/index.js';

export type InvitationRow = typeof serviceRequestInvitations.$inferSelect;
type InvitationStatus = InvitationRow['status'];

const OPEN: InvitationStatus[] = ['invited', 'viewed', 'quoted'];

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

  serviceCategories(db: DbOrTx = this.db) {
    return db
      .select()
      .from(categories)
      .where(
        and(
          eq(categories.kind, 'service'),
          eq(categories.isActive, true),
          isNull(categories.deletedAt),
        ),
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
                .from(services)
                .where(
                  and(
                    eq(services.businessId, businesses.id),
                    eq(services.bookingMode, 'on_demand'),
                    eq(services.status, 'published'),
                    isNull(services.deletedAt),
                    inArray(services.categoryId, categoryIds),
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

  async invite(requestId: string, businessIds: string[], tx: DbOrTx): Promise<void> {
    if (businessIds.length === 0) return;
    const rows = await tx
      .insert(serviceRequestInvitations)
      .values(businessIds.map((businessId) => ({ serviceRequestId: requestId, businessId })))
      .onConflictDoNothing()
      .returning();
    if (rows.length === 0) return;
    await tx
      .insert(invitationStatusHistory)
      .values(rows.map((row) => ({ invitationId: row.id, toStatus: row.status })));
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
          inArray(serviceRequestInvitations.status, OPEN),
          keep ? ne(serviceRequestInvitations.businessId, keep) : undefined,
        ),
      );
    for (const row of rows) await this.move(row, to, actorId, tx);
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
