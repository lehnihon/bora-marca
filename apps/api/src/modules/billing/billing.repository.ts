import { accountTypeOf } from '../users/user-profiles.repository.js';
import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq } from 'drizzle-orm';

import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import {
  billingCheckouts,
  billingWebhookEvents,
  planPrices,
  plans,
  providerCustomers,
  subscriptions,
} from '../../database/schema/index.js';

/** Persistência da cobrança dos planos. Não decide regra nem erro. */
@Injectable()
export class BillingRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(run: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(run);
  }

  async isProfessional(userId: string): Promise<boolean> {
    return (await accountTypeOf(this.db, userId)) === 'professional';
  }

  paidPlans() {
    return this.db.select().from(plans).where(eq(plans.status, 'active'));
  }

  async activePrice(planId: string, db: DbOrTx = this.db) {
    const [row] = await db
      .select()
      .from(planPrices)
      .where(and(eq(planPrices.planId, planId), eq(planPrices.status, 'active')));
    return row;
  }

  prices() {
    return this.db
      .select({ price: planPrices, code: plans.code })
      .from(planPrices)
      .innerJoin(plans, eq(plans.id, planPrices.planId))
      .orderBy(desc(planPrices.createdAt))
      .limit(100);
  }

  async replacePrice(
    planId: string,
    amountMinor: number,
    actorUserId: string,
    tx: DbOrTx,
  ): Promise<void> {
    await tx
      .update(planPrices)
      .set({ status: 'archived' })
      .where(and(eq(planPrices.planId, planId), eq(planPrices.status, 'active')));
    await tx
      .insert(planPrices)
      .values({ planId, amountMinor, createdByUserId: actorUserId, status: 'active' });
  }

  async setProviderProduct(priceId: string, productId: string): Promise<void> {
    await this.db
      .update(planPrices)
      .set({ providerProductId: productId })
      .where(eq(planPrices.id, priceId));
  }

  async providerCustomer(userId: string): Promise<string | null> {
    const [row] = await this.db
      .select({ id: providerCustomers.providerCustomerId })
      .from(providerCustomers)
      .where(eq(providerCustomers.userId, userId));
    return row?.id ?? null;
  }

  async saveProviderCustomer(userId: string, providerCustomerId: string): Promise<void> {
    await this.db
      .insert(providerCustomers)
      .values({ userId, providerCustomerId })
      .onConflictDoNothing();
  }

  async pendingCheckout(userId: string, planId: string, businessId: string | null) {
    const rows = await this.db
      .select()
      .from(billingCheckouts)
      .where(
        and(
          eq(billingCheckouts.userId, userId),
          eq(billingCheckouts.planId, planId),
          eq(billingCheckouts.status, 'pending'),
        ),
      );
    return rows.find((row) => row.businessId === businessId);
  }

  async insertCheckout(values: typeof billingCheckouts.$inferInsert) {
    const [row] = await this.db
      .insert(billingCheckouts)
      .values(values)
      .onConflictDoNothing()
      .returning();
    return row;
  }

  async checkoutByExternalId(id: string, tx: DbOrTx) {
    const [row] = await tx
      .select()
      .from(billingCheckouts)
      .where(eq(billingCheckouts.id, id))
      .for('update');
    return row;
  }

  async completeCheckout(id: string, tx: DbOrTx): Promise<void> {
    await tx
      .update(billingCheckouts)
      .set({ status: 'completed' })
      .where(eq(billingCheckouts.id, id));
  }

  /** `false` quando o evento já foi recebido (reenvio). */
  async recordEvent(providerEventId: string, event: string, tx: DbOrTx): Promise<boolean> {
    const rows = await tx
      .insert(billingWebhookEvents)
      .values({ providerEventId, event, outcome: 'received' })
      .onConflictDoNothing()
      .returning({ id: billingWebhookEvents.providerEventId });
    return rows.length > 0;
  }

  async setOutcome(providerEventId: string, outcome: string, tx: DbOrTx): Promise<void> {
    await tx
      .update(billingWebhookEvents)
      .set({ outcome })
      .where(eq(billingWebhookEvents.providerEventId, providerEventId));
  }

  async byProviderId(providerSubscriptionId: string, tx: DbOrTx) {
    const [row] = await tx
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.providerSubscriptionId, providerSubscriptionId))
      .for('update');
    return row;
  }

  async billedLive() {
    return this.db.select().from(subscriptions).where(eq(subscriptions.source, 'paid'));
  }

  async patchSubscription(
    row: typeof subscriptions.$inferSelect,
    patch: Partial<typeof subscriptions.$inferInsert>,
    tx: DbOrTx,
  ): Promise<void> {
    await tx
      .update(subscriptions)
      .set({ ...patch, version: row.version + 1 })
      .where(eq(subscriptions.id, row.id));
  }
}
