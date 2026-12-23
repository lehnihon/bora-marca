import { Inject, Injectable, Logger } from '@nestjs/common';

import { FieldCrypto } from '../../common/field-crypto.js';
import { APP_CONFIG, type AppConfig } from '../../config/env.js';
import { MAILER, type MailerPort } from '../mail/mailer.port.js';
import { DeliveryError, PUSH_SENDER, type PushSender } from './channels.js';
import { type DeliveryRow, NotificationsRepository } from './notifications.repository.js';
import { backoffMs } from './retry-policy.js';
import {
  NOTIFICATION_REVALIDATORS,
  type NotificationRevalidator,
  type NotificationRow,
} from './revalidator.js';

/** Envia o que venceu. `sent` é o canal ter aceitado; não é entrega nem leitura. */
@Injectable()
export class DeliveryProcessor {
  private readonly logger = new Logger('Delivery');
  private readonly crypto: FieldCrypto;

  constructor(
    @Inject(NotificationsRepository) private readonly repo: NotificationsRepository,
    @Inject(MAILER) private readonly mailer: MailerPort,
    @Inject(PUSH_SENDER) private readonly push: PushSender,
    @Inject(NOTIFICATION_REVALIDATORS)
    private readonly revalidators: readonly NotificationRevalidator[],
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {
    this.crypto = new FieldCrypto(config.authSecret);
  }

  async process(now = new Date()): Promise<number> {
    const due = await this.repo.claimDue(now);
    for (const delivery of due) await this.deliver(delivery, now);
    return due.length;
  }

  /** Um job de entrega. Sem efeito se outro worker já pegou ou se ainda não venceu. */
  async processOne(deliveryId: string, now = new Date()): Promise<boolean> {
    const delivery = await this.repo.claimOne(deliveryId, now);
    if (delivery) await this.deliver(delivery, now);
    return delivery !== undefined;
  }

  private async deliver(delivery: DeliveryRow, now: Date): Promise<void> {
    const notification = await this.repo.notification(delivery.notificationId);
    if (!notification) return;
    const optedOut = await this.optedOut(notification, delivery.channel);
    if (optedOut || !(await this.stillValid(notification, now))) {
      await this.repo.updateDelivery(delivery.id, { status: 'suppressed' });
      await this.summarize(notification.id);
      return;
    }
    try {
      const messageId = await this.send(delivery, notification);
      await this.repo.updateDelivery(delivery.id, {
        status: 'sent',
        sentAt: now,
        attemptCount: delivery.attemptCount + 1,
        providerMessageId: messageId,
        lastErrorCode: null,
      });
    } catch (error) {
      const failure =
        error instanceof DeliveryError ? error : new DeliveryError('unavailable', true);
      const attempts = delivery.attemptCount + 1;
      const retry = failure.transient && attempts < delivery.maxAttempts;
      await this.repo.updateDelivery(delivery.id, {
        status: retry ? 'retrying' : 'failed',
        attemptCount: attempts,
        nextAttemptAt: new Date(now.getTime() + backoffMs(attempts)),
        lastErrorCode: failure.code,
      });
      if (failure.code === 'invalid_token' && delivery.deviceTokenId) {
        await this.repo.revokeToken(delivery.deviceTokenId);
      }
      // Alerta operacional sem destino nem conteúdo.
      if (!retry) this.logger.error(`delivery ${delivery.id} failed: ${failure.code}`);
    }
    await this.summarize(notification.id);
  }

  /** A preferência vale na hora do envio, não só quando o aviso foi programado. Crítico sempre sai. */
  private async optedOut(
    notification: NotificationRow,
    channel: DeliveryRow['channel'],
  ): Promise<boolean> {
    if (notification.isCritical) return false;
    const preferences = await this.repo.preferences(notification.userId);
    return preferences.some(
      (item) =>
        item.notificationType === notification.notificationType &&
        item.channel === channel &&
        !item.enabled,
    );
  }

  private async stillValid(notification: NotificationRow, now: Date): Promise<boolean> {
    if (notification.status === 'cancelled') return false;
    const revalidator = this.revalidators.find((item) =>
      item.types.includes(notification.notificationType),
    );
    return revalidator ? revalidator.isStillValid(notification, now) : true;
  }

  private async send(delivery: DeliveryRow, notification: NotificationRow): Promise<string | null> {
    const route = notification.data['route'] ?? null;
    if (delivery.channel === 'push') {
      const token = delivery.deviceTokenId
        ? await this.repo.token(delivery.deviceTokenId)
        : undefined;
      if (!token || token.revokedAt) throw new DeliveryError('invalid_token', false);
      const result = await this.push.send({
        notificationId: notification.id,
        token: this.crypto.decrypt(token.tokenCiphertext),
        title: notification.title,
        body: notification.body,
        route,
        idempotencyKey: delivery.idempotencyKey,
      });
      return result.messageId;
    }
    if (!delivery.destinationCiphertext) throw new DeliveryError('rejected', false);
    await this.mailer.send({
      kind: 'notification',
      to: this.crypto.decrypt(delivery.destinationCiphertext),
      subject: notification.title,
      text: notification.body,
      actionUrl: `${this.config.webUrl}${route ?? ''}`,
    });
    return null;
  }

  private async summarize(notificationId: string): Promise<void> {
    const statuses = (await this.repo.deliveryStatuses(notificationId)).map((row) => row.status);
    if (statuses.some((status) => ['pending', 'retrying', 'sending'].includes(status))) {
      await this.repo.setStatus(notificationId, 'processing');
      return;
    }
    const sent = statuses.filter((status) => status === 'sent' || status === 'delivered').length;
    const failed = statuses.filter((status) => status === 'failed').length;
    if (sent === 0 && failed === 0) await this.repo.setStatus(notificationId, 'cancelled');
    else if (failed === 0) await this.repo.setStatus(notificationId, 'sent');
    else await this.repo.setStatus(notificationId, sent > 0 ? 'partially_sent' : 'failed');
  }
}
