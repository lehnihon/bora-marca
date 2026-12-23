import { randomUUID } from 'node:crypto';

import { Inject, Injectable, Logger } from '@nestjs/common';

import type { DbOrTx } from '../../database/client.js';
import { toLocalDateTime } from '../scheduling/zoned-time.js';
import { PublicMediaPublisher } from '../media/public/public-media.publisher.js';
import { PUSH_SENDER, type PushSender } from './channels.js';
import type { DomainEvent, NotificationDraft } from './events.js';
import { NotificationsRepository } from './notifications.repository.js';
import { OutboxRepository, type OutboxRow } from './outbox.repository.js';
import { outOfQuietHours } from './quiet-hours.js';
import { maxAttempts } from './retry-policy.js';
import { draftsFor } from './templates.js';

const DEFAULT_ZONE = 'America/Sao_Paulo';

/** Transforma eventos da outbox em avisos e entregas, uma vez por identidade. */
@Injectable()
export class OutboxDispatcher {
  private readonly logger = new Logger('Outbox');
  private readonly workerId = randomUUID();

  constructor(
    @Inject(OutboxRepository) private readonly outbox: OutboxRepository,
    @Inject(NotificationsRepository) private readonly repo: NotificationsRepository,
    @Inject(PUSH_SENDER) private readonly push: PushSender,
    @Inject(PublicMediaPublisher) private readonly publisher: PublicMediaPublisher,
  ) {}

  async dispatch(now = new Date()): Promise<number> {
    const batch = await this.outbox.claimBatch(this.workerId, now);
    for (const row of batch) {
      try {
        await this.handle(row, now);
      } catch (error) {
        const code = error instanceof Error ? error.name : 'unknown';
        this.logger.error(`event ${row.id} failed: ${code}`);
        await this.outbox.failed(row, now, code);
      }
    }
    return batch.length;
  }

  private handle(row: OutboxRow, now: Date): Promise<void> {
    const event = row.payload['event'] as DomainEvent;
    return this.repo.transaction(async (tx) => {
      const cityName = await this.repo.cityName(event.cityId, tx);
      const recipient = await this.repo.recipient(event.recipientUserId, tx);
      const local = toLocalDateTime(row.createdAt, recipient?.timezone ?? DEFAULT_ZONE);
      const localTime = `${local.slice(8, 10)}/${local.slice(5, 7)} às ${local.slice(11)}`;
      for (const draft of draftsFor(event, { cityName, localTime })) {
        await this.notify(draft, now, tx);
      }
      // Mídia pública Pro acompanha o plano; se falhar, a outbox tenta de novo.
      if (event.type === 'subscription.entitlement_changed' && event.businessId) {
        await this.publisher.sync(event.businessId, now);
      }
      await this.outbox.published(row.id, now, tx);
    });
  }

  /** Grava aviso e entregas; repetir a mesma identidade não faz nada. */
  async notify(draft: NotificationDraft, now: Date, tx: DbOrTx): Promise<void> {
    const recipient = await this.repo.recipient(draft.userId, tx);
    if (!recipient) return;
    let when = draft.scheduledFor ?? now;
    // Aviso crítico não espera.
    if (!draft.critical && !draft.ignoreQuietHours) {
      when = outOfQuietHours(
        when,
        recipient.timezone ?? DEFAULT_ZONE,
        recipient.quietStart ?? '20:00',
        recipient.quietEnd ?? '08:00',
      );
    }
    if (draft.expiresAt && when >= draft.expiresAt) return;
    const notification = await this.repo.insert(draft, when, tx);
    if (!notification) return;

    const preferences = await this.repo.preferences(draft.userId, tx);
    const enabled = (channel: 'push') =>
      draft.channels
        ? draft.channels.includes(channel)
        : draft.critical ||
          (preferences.find(
            (item) => item.notificationType === draft.type && item.channel === channel,
          )?.enabled ??
            draft.type !== 'marketing');
    const common = {
      notificationId: notification.id,
      maxAttempts: maxAttempts(draft.critical),
      nextAttemptAt: when,
    };
    const tokens = enabled('push') ? await this.repo.activeTokens(draft.userId, tx) : [];
    const deliveries = [
      ...tokens.map((token) => ({
        ...common,
        channel: 'push' as const,
        deviceTokenId: token.id,
        providerKey: this.push.providerKey,
        idempotencyKey: `${notification.id}:push:${token.id}`,
      })),
    ];
    // Sem aparelho com push o aviso vale só na caixa interna, que é o canal de leitura (ADR 0020).
    await this.repo.insertDeliveries(deliveries, tx);
  }
}
