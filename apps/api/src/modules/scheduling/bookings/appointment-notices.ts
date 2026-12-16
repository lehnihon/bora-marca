import { Inject, Injectable } from '@nestjs/common';
import { reminderOffsets } from '@bora-marca/contracts';

import type { DbOrTx } from '../../../database/client.js';
import { NotificationsRepository } from '../../notifications/notifications.repository.js';
import { OutboxDispatcher } from '../../notifications/outbox-dispatcher.js';
import { OutboxRepository } from '../../notifications/outbox.repository.js';
import type { AppointmentNotice } from '../../notifications/events.js';
import { toLocalDateTime } from '../zoned-time.js';
import { type AppointmentRow, BookingRepository } from './booking.repository.js';

const subjectOf = (appointmentId: string) => `appointment:${appointmentId}`;
const DEFAULT_OFFSETS = { push: [1440, 60], email: [1440] } as const;

export const whenLabel = (instant: Date, timezone: string) => {
  const local = toLocalDateTime(instant, timezone);
  return `${local.slice(8, 10)}/${local.slice(5, 7)} às ${local.slice(11)}`;
};

/** Quem é avisado de cada mudança e os lembretes (FR-NOTIFICATION-009 a 015). */
@Injectable()
export class AppointmentNotices {
  constructor(
    @Inject(BookingRepository) private readonly repo: BookingRepository,
    @Inject(OutboxRepository) private readonly outbox: OutboxRepository,
    @Inject(OutboxDispatcher) private readonly dispatcher: OutboxDispatcher,
    @Inject(NotificationsRepository) private readonly notifications: NotificationsRepository,
  ) {}

  /** Profissional com conta ativa; sem ela, quem administra o negócio. */
  async providers(row: AppointmentRow, tx: DbOrTx, staffId = row.staffMemberId) {
    const own = staffId ? await this.repo.staffUserId(staffId, tx) : null;
    return own ? [own] : this.repo.managerIds(row.businessId, tx);
  }

  /**
   * Quem recebe o lembrete do lado do negócio (FR-NOTIFICATION-010): o profissional com conta ativa e quem
   * administra com alertas operacionais. Sem conta do profissional, quem administra assume.
   */
  async reminderRecipients(row: AppointmentRow, tx: DbOrTx): Promise<string[]> {
    const own = row.staffMemberId ? await this.repo.staffUserId(row.staffMemberId, tx) : null;
    const alerted = await this.repo.alertedManagerIds(row.businessId, tx);
    if (own) return [...new Set([own, ...alerted])];
    return alerted.length > 0 ? alerted : this.repo.managerIds(row.businessId, tx);
  }

  async critical(
    kind: AppointmentNotice,
    row: AppointmentRow,
    recipients: readonly string[],
    tx: DbOrTx,
  ): Promise<void> {
    for (const recipientUserId of new Set(recipients)) {
      await this.outbox.append(
        {
          type: `appointment.${kind}`,
          appointmentId: row.id,
          recipientUserId,
          audience: recipientUserId === row.customerUserId ? 'customer' : 'provider',
          businessName: row.businessNameSnapshot,
          cityId: row.cityId,
          when: whenLabel(row.startsAt, row.businessTimezone),
          version: row.version,
        },
        tx,
      );
    }
  }

  async cancelReminders(appointmentId: string, tx: DbOrTx, audience?: 'provider'): Promise<void> {
    await this.notifications.cancelBySubject(
      subjectOf(appointmentId),
      ['appointment_reminder'],
      tx,
      audience,
    );
  }

  /** Programa só o que ainda está no futuro; dentro de 1 hora, um único aviso imediato. */
  async scheduleReminders(
    row: AppointmentRow,
    tx: DbOrTx,
    audiences: readonly ('customer' | 'provider')[] = ['customer', 'provider'],
    now = new Date(),
  ): Promise<void> {
    const startsAt = row.startsAt.getTime();
    if (startsAt <= now.getTime()) return;
    const immediate = startsAt - now.getTime() <= 3_600_000;
    for (const audience of audiences) {
      const users =
        audience === 'customer' ? [row.customerUserId] : await this.reminderRecipients(row, tx);
      for (const userId of users) {
        if (immediate) {
          await this.remind(row, userId, audience, 'immediate', now, ['push', 'email'], tx, now);
          continue;
        }
        const preferences = await this.notifications.preferences(userId, tx);
        const hasDevice = (await this.notifications.activeTokens(userId, tx)).length > 0;
        for (const offset of reminderOffsets) {
          const when = new Date(startsAt - offset * 60_000);
          if (when <= now) continue;
          const channels = (['push', 'email'] as const).filter((channel) => {
            const saved = preferences.find(
              (item) =>
                item.notificationType === 'appointment_reminder' && item.channel === channel,
            );
            const offsets: readonly number[] =
              saved?.reminderOffsetsMinutes ?? DEFAULT_OFFSETS[channel];
            return (saved?.enabled ?? true) && offsets.includes(offset);
          });
          // Sem aparelho registrado, o lembrete de push cai para o e-mail (se não foi desligado).
          const emailOff = preferences.some(
            (item) =>
              item.notificationType === 'appointment_reminder' &&
              item.channel === 'email' &&
              !item.enabled,
          );
          if (!hasDevice && channels.includes('push') && !channels.includes('email') && !emailOff) {
            channels.push('email');
          }
          if (channels.length > 0) {
            await this.remind(row, userId, audience, String(offset), when, channels, tx, now);
          }
        }
      }
    }
  }

  private async remind(
    row: AppointmentRow,
    userId: string,
    audience: 'customer' | 'provider',
    offset: string,
    when: Date,
    channels: ('push' | 'email')[],
    tx: DbOrTx,
    now: Date,
  ): Promise<void> {
    const startsAt = row.startsAt.toISOString();
    await this.dispatcher.notify(
      {
        userId,
        type: 'appointment_reminder',
        critical: false,
        title: 'Lembrete de horário marcado',
        body: `${row.businessNameSnapshot}: ${whenLabel(row.startsAt, row.businessTimezone)}.`,
        data: {
          route: `/appointments/${row.id}`,
          subject: subjectOf(row.id),
          audience,
          startsAt,
          staff: row.staffMemberId ?? '',
        },
        cityId: row.cityId,
        deduplicationKey: [row.id, offset, userId, startsAt, row.staffMemberId ?? '-'].join('|'),
        scheduledFor: when,
        // Se o silêncio empurrar para depois do início, o lembrete é pulado.
        expiresAt: row.startsAt,
        channels,
      },
      now,
      tx,
    );
  }
}
