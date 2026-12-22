import { Inject, Injectable } from '@nestjs/common';
import { and, eq, inArray, isNotNull, isNull, lt, ne, notExists, or, sql } from 'drizzle-orm';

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
  serviceRequestAttachments,
  serviceRequests,
  userProfiles,
} from '../../database/schema/index.js';

const BATCH = 100;

export interface ExpiredEvidence {
  readonly verificationId: string;
  readonly claimId: string;
  readonly mediaId: string | null;
}

export interface ExpiredRequestPhoto {
  readonly attachmentId: string;
  readonly requestId: string;
  readonly mediaId: string;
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
    if (item.mediaId) await this.removeMedia(item.mediaId, now, tx);
  }

  /** Fotos de pedidos encerrados há mais que o prazo. Contestação sem decisão segura as fotos. */
  expiredRequestPhotos(limit: Date): Promise<ExpiredRequestPhoto[]> {
    return this.db
      .select({
        attachmentId: serviceRequestAttachments.id,
        requestId: serviceRequests.id,
        mediaId: serviceRequestAttachments.mediaId,
      })
      .from(serviceRequestAttachments)
      .innerJoin(
        serviceRequests,
        eq(serviceRequests.id, serviceRequestAttachments.serviceRequestId),
      )
      .where(
        and(
          inArray(serviceRequests.status, ['completed', 'declined', 'cancelled', 'expired']),
          // Uma declaração de pagamento depois da conclusão não reinicia o prazo.
          lt(
            sql`coalesce(${serviceRequests.completedAt}, ${serviceRequests.updatedAt})`,
            limit.toISOString(),
          ),
          or(isNull(serviceRequests.disputeOpenedAt), isNotNull(serviceRequests.disputeResolvedAt)),
        ),
      )
      .limit(BATCH);
  }

  /** Sai o vínculo e o que descreve o arquivo; a linha da mídia fica marcada como apagada. */
  async removeRequestPhoto(item: ExpiredRequestPhoto, now: Date, tx: DbOrTx): Promise<void> {
    await tx
      .delete(serviceRequestAttachments)
      .where(eq(serviceRequestAttachments.id, item.attachmentId));
    await this.removeMedia(item.mediaId, now, tx);
  }

  /**
   * Arquivos privados enviados e nunca usados. Só as finalidades cujo único vínculo é conhecido aqui
   * (foto de pedido e comprovante); envio ainda `pending_upload` tem prazo próprio.
   */
  async unlinkedUploads(limit: Date): Promise<string[]> {
    const attached = this.db
      .select({ one: sql`1` })
      .from(serviceRequestAttachments)
      .where(eq(serviceRequestAttachments.mediaId, mediaAssets.id));
    const evidence = this.db
      .select({ one: sql`1` })
      .from(claimVerifications)
      .where(eq(claimVerifications.manualEvidenceMediaId, mediaAssets.id));
    const profilePhoto = this.db
      .select({ one: sql`1` })
      .from(userProfiles)
      .where(eq(userProfiles.photoMediaId, mediaAssets.id));
    const rows = await this.db
      .select({ id: mediaAssets.id })
      .from(mediaAssets)
      .where(
        and(
          inArray(mediaAssets.purpose, ['request_attachment', 'claim_evidence', 'customer_photo']),
          inArray(mediaAssets.status, ['ready', 'rejected', 'failed']),
          lt(mediaAssets.createdAt, limit),
          notExists(attached),
          notExists(evidence),
          notExists(profilePhoto),
        ),
      )
      .limit(BATCH);
    return rows.map((row) => row.id);
  }

  async removeMedia(mediaId: string, now: Date, tx: DbOrTx): Promise<void> {
    await tx.delete(mediaVariants).where(eq(mediaVariants.mediaId, mediaId));
    await tx
      .update(mediaAssets)
      .set({ status: 'deleted', deletedAt: now, altText: null, updatedAt: now })
      .where(eq(mediaAssets.id, mediaId));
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
