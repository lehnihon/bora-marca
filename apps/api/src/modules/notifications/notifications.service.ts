import { Inject, Injectable } from '@nestjs/common';
import {
  type DeviceTokenInput,
  type DeliverySummary,
  type FailedDelivery,
  type NotificationItem,
  type NotificationPreferences,
  reminderOffsets,
} from '@bora-marca/contracts';

import { decodeCursor } from '../../common/cursor.js';
import { notFound } from '../../common/errors.js';
import { FieldCrypto } from '../../common/field-crypto.js';
import { type PageResult, toPage } from '../../common/page.js';
import { APP_CONFIG, type AppConfig } from '../../config/env.js';
import { AuditLogRepository } from '../audit/audit-log.repository.js';
import type { Actor } from '../authz/actor.js';
import { invalidCursor } from '../businesses/location/neighborhoods.errors.js';
import { PUSH_SENDER, type PushSender } from './channels.js';
import { NotificationPipeline } from './notification-pipeline.js';
import { notRetryable } from './notifications.errors.js';
import { NotificationsRepository, type PreferenceRow } from './notifications.repository.js';

const DEFAULTS: Record<'push' | 'email', readonly number[]> = { push: [1440, 60], email: [1440] };

const reminderPreference = (rows: readonly PreferenceRow[], channel: 'push' | 'email') => {
  const row = rows.find(
    (item) => item.notificationType === 'appointment_reminder' && item.channel === channel,
  );
  const offsets = row?.reminderOffsetsMinutes ?? DEFAULTS[channel];
  return {
    enabled: row?.enabled ?? true,
    offsetsMinutes: reminderOffsets.filter((offset) => offsets.includes(offset)),
  };
};

@Injectable()
export class NotificationsService {
  private readonly crypto: FieldCrypto;

  constructor(
    @Inject(NotificationsRepository) private readonly repo: NotificationsRepository,
    @Inject(NotificationPipeline) private readonly pipeline: NotificationPipeline,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
    @Inject(PUSH_SENDER) private readonly push: PushSender,
    @Inject(APP_CONFIG) config: AppConfig,
  ) {
    this.crypto = new FieldCrypto(config.authSecret);
  }

  async inbox(
    actor: Actor,
    limit: number,
    cursor: string | undefined,
  ): Promise<PageResult<NotificationItem>> {
    const after = cursor ? decodeCursor(cursor) : null;
    if (cursor && !after) throw invalidCursor();
    const rows = await this.repo.inbox(actor.userId, new Date(), limit, after);
    return toPage(rows, limit, (row) => ({ at: row.createdAt, id: row.id })).map((row) => ({
      id: row.id,
      title: row.title,
      body: row.body,
      route: row.data['route'] ?? null,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  async preferences(actor: Actor): Promise<NotificationPreferences> {
    const rows = await this.repo.preferences(actor.userId);
    return {
      reminders: {
        push: reminderPreference(rows, 'push'),
        email: reminderPreference(rows, 'email'),
      },
    };
  }

  async savePreferences(
    actor: Actor,
    input: NotificationPreferences,
  ): Promise<NotificationPreferences> {
    await this.repo.transaction(async (tx) => {
      for (const channel of ['push', 'email'] as const) {
        const value = input.reminders[channel];
        await this.repo.savePreference(
          {
            userId: actor.userId,
            notificationType: 'appointment_reminder',
            channel,
            enabled: value.enabled,
            reminderOffsetsMinutes: [...value.offsetsMinutes],
          },
          tx,
        );
      }
    });
    return this.preferences(actor);
  }

  async registerDevice(actor: Actor, input: DeviceTokenInput): Promise<{ id: string }> {
    const id = await this.repo.saveToken({
      userId: actor.userId,
      platform: input.platform,
      providerKey: this.push.providerKey,
      tokenHash: this.crypto.hash('device', input.token),
      tokenCiphertext: this.crypto.encrypt(input.token),
      deviceName: input.deviceName,
    });
    return { id };
  }

  async revokeDevice(actor: Actor, tokenId: string): Promise<{ id: string }> {
    if (!(await this.repo.revokeToken(tokenId, actor.userId))) throw notFound();
    return { id: tokenId };
  }

  async failed(): Promise<FailedDelivery[]> {
    const rows = await this.repo.failedDeliveries(100);
    return rows.map(({ delivery, title }) => ({
      id: delivery.id,
      channel: delivery.channel,
      destinationMasked: delivery.destinationMasked,
      title,
      attemptCount: delivery.attemptCount,
      errorCode: delivery.lastErrorCode,
      updatedAt: delivery.updatedAt.toISOString(),
    }));
  }

  /** Saúde das entregas: contagens por canal e status, fila mais antiga e eventos presos. Sem conteúdo. */
  async summary(now = new Date()): Promise<DeliverySummary> {
    const [counts, oldest, failedEvents] = await Promise.all([
      this.repo.deliveryCounts(new Date(now.getTime() - 86_400_000)),
      this.repo.oldestDue(now),
      this.repo.failedEventCount(),
    ]);
    return {
      last24h: counts,
      oldestDueSeconds: oldest
        ? Math.max(0, Math.floor((now.getTime() - oldest.getTime()) / 1000))
        : null,
      failedEvents,
    };
  }

  async replay(actor: Actor, deliveryId: string): Promise<{ id: string }> {
    await this.repo.transaction(async (tx) => {
      if (!(await this.repo.requeue(deliveryId, tx))) throw notRetryable();
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'admin',
          action: 'notification_delivery_replayed',
          targetType: 'notification_delivery',
          targetId: deliveryId,
        },
        tx,
      );
    });
    this.pipeline.kick();
    return { id: deliveryId };
  }
}
