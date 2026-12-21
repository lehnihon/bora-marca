import { Inject, Injectable } from '@nestjs/common';

import { AuditLogRepository } from '../audit/audit-log.repository.js';
import { MediaService } from '../media/media.service.js';
import { OBJECT_STORAGE, type ObjectStoragePort } from '../media/storage/object-storage.port.js';
import type { Sweep } from '../notifications/sweep.js';
import { RetentionRepository } from './retention.repository.js';

const DAY = 86_400_000;
const INTERVAL_MS = 3_600_000;

/** Prazos de DATABASE_SCHEMA §9.2, em dias. */
export const RETENTION_DAYS = {
  otp: 30,
  claimEvidence: 180,
  requestAttachment: 90,
  unlinkedUpload: 1,
  revokedDeviceToken: 30,
  notification: 90,
  publishedOutbox: 30,
} as const;

/** Apaga o que passou do prazo. Repetir não tem efeito. */
@Injectable()
export class RetentionService implements Sweep {
  private lastRun = 0;

  constructor(
    @Inject(RetentionRepository) private readonly repo: RetentionRepository,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStoragePort,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
    @Inject(MediaService) private readonly media: MediaService,
  ) {}

  /** As tarefas de tempo rodam a cada passada da fila; a purga não precisa mais que uma por hora. */
  async run(now: Date): Promise<void> {
    if (now.getTime() - this.lastRun < INTERVAL_MS) return;
    this.lastRun = now.getTime();
    await this.purge(now);
  }

  async purge(now: Date): Promise<void> {
    const before = (days: number) => new Date(now.getTime() - days * DAY);
    await this.repo.otpChallenges(before(RETENTION_DAYS.otp));
    await this.claimEvidence(before(RETENTION_DAYS.claimEvidence), now);
    await this.requestPhotos(before(RETENTION_DAYS.requestAttachment), now);
    await this.unlinkedUploads(before(RETENTION_DAYS.unlinkedUpload), now);
    await this.repo.notices(before(RETENTION_DAYS.notification));
    await this.repo.revokedTokens(before(RETENTION_DAYS.revokedDeviceToken));
    await this.repo.publishedOutbox(before(RETENTION_DAYS.publishedOutbox));
    // Upload que venceu sem ser concluído: o arquivo bruto não fica guardado (MEDIA-07).
    await this.media.expirePendingUploads(now);
  }

  private async requestPhotos(limit: Date, now: Date): Promise<void> {
    for (const item of await this.repo.expiredRequestPhotos(limit)) {
      for (const key of await this.repo.mediaKeys(item.mediaId)) await this.storage.delete(key);
      await this.repo.transaction(async (tx) => {
        await this.repo.removeRequestPhoto(item, now, tx);
        await this.audit.record(
          {
            actorUserId: null,
            actorType: 'system',
            action: 'request_attachment_purged',
            targetType: 'service_request',
            targetId: item.requestId,
          },
          tx,
        );
      });
    }
  }

  private async unlinkedUploads(limit: Date, now: Date): Promise<void> {
    for (const mediaId of await this.repo.unlinkedUploads(limit)) {
      for (const key of await this.repo.mediaKeys(mediaId)) await this.storage.delete(key);
      await this.repo.transaction((tx) => this.repo.removeMedia(mediaId, now, tx));
    }
  }

  /** CNPJ, nota e comprovante saem depois da decisão; a decisão e o motivo permanecem no claim. */
  private async claimEvidence(limit: Date, now: Date): Promise<void> {
    for (const item of await this.repo.expiredEvidence(limit)) {
      // Os objetos saem antes do registro: se a remoção falhar, a próxima passada tenta de novo.
      if (item.mediaId) {
        for (const key of await this.repo.mediaKeys(item.mediaId)) await this.storage.delete(key);
      }
      await this.repo.transaction(async (tx) => {
        await this.repo.removeEvidence(item, now, tx);
        await this.audit.record(
          {
            actorUserId: null,
            actorType: 'system',
            action: 'claim_evidence_purged',
            targetType: 'business_claim',
            targetId: item.claimId,
          },
          tx,
        );
      });
    }
  }
}
