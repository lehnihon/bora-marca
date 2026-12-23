import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, inArray, lt, lte, or } from 'drizzle-orm';

import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import { outboxEvents } from '../../database/schema/index.js';
import type { DomainEvent } from './events.js';

export type OutboxRow = typeof outboxEvents.$inferSelect;

const LEASE_MS = 60_000;

function aggregateOf(event: DomainEvent): [type: string, id: string] {
  if ('reviewId' in event) return ['review', event.reviewId];
  if ('sourceId' in event) return ['tracking', event.sourceId];
  if ('subscriptionId' in event) return ['subscription', event.subscriptionId];
  if ('claimId' in event) return ['business_claim', event.claimId];
  if ('requestId' in event) return ['service_request', event.requestId];
  if ('orderId' in event) return ['order', event.orderId];
  if ('appointmentId' in event) return ['appointment', event.appointmentId];
  return ['business', event.businessId];
}

@Injectable()
export class OutboxRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /** Grava na transação da mudança de domínio; repetir o mesmo fato não cria outro evento. */
  async append(event: DomainEvent, tx: DbOrTx): Promise<void> {
    const [aggregateType, aggregateId] = aggregateOf(event);
    await tx
      .insert(outboxEvents)
      .values({
        eventType: event.type,
        aggregateType,
        aggregateId,
        cityId: event.cityId,
        // Relógio da aplicação, o mesmo que decide o que já venceu; o do banco pode estar adiantado.
        availableAt: new Date(),
        payload: { version: 1, event },
        idempotencyKey: `${event.type}:${aggregateId}:${String('version' in event ? event.version : 1)}:${event.recipientUserId}`,
      })
      .onConflictDoNothing();
  }

  /** Toma um lote com lease; um lease vencido (processo morto) volta a ser elegível. */
  async claimBatch(workerId: string, now: Date, limit = 20): Promise<OutboxRow[]> {
    return this.db.transaction(async (tx) => {
      const due = await tx
        .select({ id: outboxEvents.id })
        .from(outboxEvents)
        .where(
          or(
            and(eq(outboxEvents.status, 'pending'), lte(outboxEvents.availableAt, now)),
            and(
              eq(outboxEvents.status, 'processing'),
              lt(outboxEvents.lockedAt, new Date(now.getTime() - LEASE_MS)),
            ),
          ),
        )
        .orderBy(asc(outboxEvents.availableAt))
        .limit(limit)
        .for('update', { skipLocked: true });
      if (due.length === 0) return [];
      return tx
        .update(outboxEvents)
        .set({ status: 'processing', lockedAt: now, lockedBy: workerId, updatedAt: now })
        .where(
          inArray(
            outboxEvents.id,
            due.map((row) => row.id),
          ),
        )
        .returning();
    });
  }

  async published(id: string, now: Date, tx: DbOrTx): Promise<void> {
    await tx
      .update(outboxEvents)
      .set({ status: 'published', publishedAt: now, lockedAt: null, updatedAt: now })
      .where(eq(outboxEvents.id, id));
  }

  async failed(row: OutboxRow, now: Date, code: string): Promise<void> {
    const attempts = row.attemptCount + 1;
    await this.db
      .update(outboxEvents)
      .set({
        status: attempts >= row.maxAttempts ? 'failed' : 'pending',
        attemptCount: attempts,
        availableAt: new Date(now.getTime() + 2 ** attempts * 30_000),
        lockedAt: null,
        lastErrorCode: code,
        updatedAt: now,
      })
      .where(eq(outboxEvents.id, row.id));
  }
}
