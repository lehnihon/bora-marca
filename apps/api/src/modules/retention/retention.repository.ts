import { Inject, Injectable } from '@nestjs/common';
import { and, eq, inArray, isNotNull, lt, ne, notExists, or, sql } from 'drizzle-orm';

import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import {
  businessClaims,
  claimVerifications,
  deviceTokens,
  mediaAssets,
  mediaVariants,
  notificationDeliveries,
  notifications,
  outboxEvents,
} from '../../database/schema/index.js';

const BATCH = 100;

export interface ExpiredEvidence {
  readonly verificationId: string;
  readonly claimId: string;
  readonly mediaId: string | null;
}

@Injectable()
export class RetentionRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(work: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(work);
  }

  /** Código e destino: some o desafio inteiro, que já não serve para nada. */
  async otpChallenges(limit: Date): Promise<void> {
    await this.db
      .delete(claimVerifications)
      .where(
        and(
          eq(claimVerifications.method, 'otp'),
          or(
            and(ne(claimVerifications.status, 'pending'), lt(claimVerifications.updatedAt, limit)),
            lt(claimVerifications.expiresAt, limit),
          ),
        ),
      );
  }

  /** Comprovantes de claims encerrados há mais que o prazo. */
  expiredEvidence(limit: Date): Promise<ExpiredEvidence[]> {
    return this.db
      .select({
        verificationId: claimVerifications.id,
        claimId: businessClaims.id,
        mediaId: claimVerifications.manualEvidenceMediaId,
      })
      .from(claimVerifications)
      .innerJoin(businessClaims, eq(businessClaims.id, claimVerifications.claimId))
      .where(
        and(
          eq(claimVerifications.method, 'manual_evidence'),
          or(
            and(
              inArray(businessClaims.status, ['approved', 'rejected']),
              lt(businessClaims.decidedAt, limit),
            ),
            and(
              inArray(businessClaims.status, ['cancelled', 'expired']),
              lt(businessClaims.updatedAt, limit),
            ),
          ),
        ),
      )
      .limit(BATCH);
  }

  async mediaKeys(mediaId: string): Promise<string[]> {
    const masters = await this.db
      .select({ key: mediaAssets.storageKey })
      .from(mediaAssets)
      .where(eq(mediaAssets.id, mediaId));
    const variants = await this.db
      .select({ key: mediaVariants.storageKey })
      .from(mediaVariants)
      .where(eq(mediaVariants.mediaId, mediaId));
    return [...masters, ...variants].map((row) => row.key);
  }

  async removeEvidence(item: ExpiredEvidence, now: Date, tx: DbOrTx): Promise<void> {
    await tx.delete(claimVerifications).where(eq(claimVerifications.id, item.verificationId));
    if (!item.mediaId) return;
    await tx.delete(mediaVariants).where(eq(mediaVariants.mediaId, item.mediaId));
    await tx
      .update(mediaAssets)
      .set({ status: 'deleted', deletedAt: now, altText: null, updatedAt: now })
      .where(eq(mediaAssets.id, item.mediaId));
  }

  async publishedOutbox(limit: Date): Promise<void> {
    await this.db
      .delete(outboxEvents)
      .where(and(eq(outboxEvents.status, 'published'), lt(outboxEvents.publishedAt, limit)));
  }

  /** Conteúdo e destino dos avisos já encerrados. */
  async notices(limit: Date): Promise<void> {
    const open = this.db
      .select({ one: sql`1` })
      .from(notificationDeliveries)
      .where(
        and(
          eq(notificationDeliveries.notificationId, notifications.id),
          inArray(notificationDeliveries.status, ['pending', 'retrying', 'sending']),
        ),
      );
    const due = await this.db
      .select({ id: notifications.id })
      .from(notifications)
      .where(
        and(
          lt(notifications.createdAt, limit),
          lt(notifications.scheduledFor, limit),
          notExists(open),
        ),
      )
      .limit(BATCH);
    const ids = due.map((row) => row.id);
    if (ids.length === 0) return;
    await this.db.transaction(async (tx) => {
      await tx
        .delete(notificationDeliveries)
        .where(inArray(notificationDeliveries.notificationId, ids));
      await tx.delete(notifications).where(inArray(notifications.id, ids));
    });
  }

  async revokedTokens(limit: Date): Promise<void> {
    const due = await this.db
      .select({ id: deviceTokens.id })
      .from(deviceTokens)
      .where(and(isNotNull(deviceTokens.revokedAt), lt(deviceTokens.revokedAt, limit)))
      .limit(BATCH);
    const ids = due.map((row) => row.id);
    if (ids.length === 0) return;
    await this.db.transaction(async (tx) => {
      await tx
        .delete(notificationDeliveries)
        .where(inArray(notificationDeliveries.deviceTokenId, ids));
      await tx.delete(deviceTokens).where(inArray(deviceTokens.id, ids));
    });
  }
}
