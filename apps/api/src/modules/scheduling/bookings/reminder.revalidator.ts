import { Inject, Injectable } from '@nestjs/common';

import type { NotificationRevalidator, NotificationRow } from '../../notifications/revalidator.js';
import { AppointmentNotices } from './appointment-notices.js';
import { BookingRepository } from './booking.repository.js';

/** Confere o agendamento imediatamente antes de cada lembrete (FR-NOTIFICATION-012). */
@Injectable()
export class ReminderRevalidator implements NotificationRevalidator {
  readonly types = ['appointment_reminder'] as const;

  constructor(
    @Inject(BookingRepository) private readonly repo: BookingRepository,
    @Inject(AppointmentNotices) private readonly notices: AppointmentNotices,
  ) {}

  async isStillValid(notification: NotificationRow, now: Date): Promise<boolean> {
    const id = notification.data['subject']?.split(':')[1];
    const row = id ? await this.repo.find(id) : undefined;
    if (!row || (row.status !== 'confirmed' && row.status !== 'on_the_way')) return false;
    if (row.startsAt <= now || row.startsAt.toISOString() !== notification.data['startsAt']) {
      return false;
    }
    if (notification.data['audience'] === 'customer') {
      return notification.userId === row.customerUserId;
    }
    if (notification.data['staff'] !== (row.staffMemberId ?? '')) return false;
    // Elegibilidade conferida de novo: a conta, o papel ou o alerta podem ter mudado.
    const recipients = await this.repo.transaction((tx) =>
      this.notices.reminderRecipients(row, tx),
    );
    return recipients.includes(notification.userId);
  }
}
