import { Inject, Injectable } from '@nestjs/common';

import type { NotificationDraft } from '../notifications/events.js';
import { NotificationsRepository } from '../notifications/notifications.repository.js';
import { OutboxDispatcher } from '../notifications/outbox-dispatcher.js';
import type { Sweep } from '../notifications/sweep.js';
import { RequestRepository } from '../quotes/request.repository.js';
import {
  AppointmentNotices,
  firstName,
  whenLabel,
} from '../scheduling/bookings/appointment-notices.js';
import { toLocalDateTime } from '../scheduling/zoned-time.js';
import { FollowUpRepository } from './follow-up.repository.js';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Passado disso o convite ou a cobrança de baixa já não faz sentido. */
const FOLLOW_UP_WINDOW = 2 * DAY;
/** Hora local em que sai a agenda do dia; a folga cobre uma parada curta do worker. */
const AGENDA_HOURS = [8, 9];
const QUOTE_OFFSETS = { customer: [1440, 60], provider: [60] } as const;

/**
 * Avisos que dependem só do relógio (TASK-045): avaliar, dar baixa, agenda do dia, data combinada no
 * orçamento e fim do plano. Cada um tem identidade própria, então repetir a passada não duplica.
 */
@Injectable()
export class FollowUpSweep implements Sweep {
  constructor(
    @Inject(FollowUpRepository) private readonly repo: FollowUpRepository,
    @Inject(OutboxDispatcher) private readonly dispatcher: OutboxDispatcher,
    @Inject(NotificationsRepository) private readonly notifications: NotificationsRepository,
    @Inject(AppointmentNotices) private readonly appointments: AppointmentNotices,
    @Inject(RequestRepository) private readonly requests: RequestRepository,
  ) {}

  async run(now: Date): Promise<void> {
    await this.reviewInvites(now);
    await this.unclosed(now);
    await this.dailyAgenda(now);
    await this.quoteReminders(now);
    await this.endingPlans(now);
  }

  private async deliver(drafts: readonly NotificationDraft[], now: Date): Promise<void> {
    const sent = await this.repo.sent(drafts.map((draft) => draft.deduplicationKey));
    for (const draft of drafts) {
      if (sent.has(draft.deduplicationKey)) continue;
      await this.repo.transaction((tx) => this.dispatcher.notify(draft, now, tx));
    }
  }

  private async reviewInvites(now: Date): Promise<void> {
    const from = new Date(now.getTime() - FOLLOW_UP_WINDOW);
    const to = new Date(now.getTime() - 2 * HOUR);
    const [appointments, requests] = await Promise.all([
      this.repo.completedAppointments(from, to),
      this.repo.completedRequests(from, to),
    ]);
    const invite = (
      row: (typeof appointments)[number] | (typeof requests)[number],
      source: 'appointments' | 'requests',
    ): NotificationDraft => ({
      userId: row.customerUserId,
      type: 'review_request',
      critical: false,
      title: 'Avalie e ganhe 5 pontos',
      body: `Como foi o atendimento de ${row.businessName ?? 'quem atendeu você'}?`,
      data: { route: `/${source}/${row.id}`, subject: `review:${row.id}` },
      cityId: row.cityId,
      deduplicationKey: `review_invite|${row.id}`,
    });
    await this.deliver(
      [
        ...appointments.map((row) => invite(row, 'appointments')),
        ...requests.map((row) => invite(row, 'requests')),
      ],
      now,
    );
  }

  private async unclosed(now: Date): Promise<void> {
    const rows = await this.repo.unclosedAppointments(
      new Date(now.getTime() - FOLLOW_UP_WINDOW),
      new Date(now.getTime() - 2 * HOUR),
    );
    for (const row of rows) {
      const users = await this.repo.transaction((tx) => this.appointments.providers(row, tx));
      await this.deliver(
        users.map((userId) => ({
          userId,
          type: 'appointment_update' as const,
          critical: false,
          title: 'Atendimento sem baixa',
          body: `${firstName(row.customerNameSnapshot)} · ${row.itemNameSnapshot}: ${whenLabel(row.startsAt, row.businessTimezone)}. Conclua ou marque a falta.`,
          data: { route: `/appointments/${row.id}`, subject: `unclosed:${row.id}` },
          cityId: row.cityId,
          deduplicationKey: `unclosed|${row.id}|${userId}`,
        })),
        now,
      );
    }
  }

  /** Um aviso por pessoa e por dia, com a quantidade e o primeiro horário. */
  private async dailyAgenda(now: Date): Promise<void> {
    const rows = await this.repo.upcomingAppointments(now, new Date(now.getTime() + DAY));
    const today = rows.filter((row) => {
      const local = toLocalDateTime(now, row.businessTimezone);
      return (
        AGENDA_HOURS.includes(Number(local.slice(11, 13))) &&
        toLocalDateTime(row.startsAt, row.businessTimezone).slice(0, 10) === local.slice(0, 10)
      );
    });
    const agendas = new Map<string, { userId: string; rows: typeof rows }>();
    for (const row of today) {
      const users = await this.repo.transaction((tx) =>
        this.appointments.reminderRecipients(row, tx),
      );
      const date = toLocalDateTime(row.startsAt, row.businessTimezone).slice(0, 10);
      for (const userId of users) {
        const key = `agenda|${userId}|${date}`;
        const agenda = agendas.get(key) ?? { userId, rows: [] };
        agenda.rows.push(row);
        agendas.set(key, agenda);
      }
    }
    const drafts: NotificationDraft[] = [];
    for (const [key, { userId, rows: mine }] of agendas) {
      const [first] = mine;
      if (!first) continue;
      const time = toLocalDateTime(first.startsAt, first.businessTimezone).slice(11);
      drafts.push({
        userId,
        type: 'appointment_update',
        critical: false,
        title:
          mine.length === 1
            ? 'Hoje você tem 1 atendimento'
            : `Hoje você tem ${String(mine.length)} atendimentos`,
        body: `O primeiro é às ${time}.`,
        data: { route: `/business/${first.businessId}/agenda`, subject: key },
        cityId: first.cityId,
        deduplicationKey: key,
      });
    }
    await this.deliver(drafts, now);
  }

  /** Mesma regra dos lembretes de horário: cliente 24h e 1h antes, quem atende só 1h. */
  private async quoteReminders(now: Date): Promise<void> {
    const rows = await this.repo.agreedQuotes(now, new Date(now.getTime() + DAY));
    for (const row of rows) {
      if (!row.startsAt) continue;
      const startsAt = row.startsAt;
      const when = whenLabel(startsAt, row.timezone);
      const managers = await this.requests.managerIds(row.businessId);
      for (const audience of ['customer', 'provider'] as const) {
        const users = audience === 'customer' ? [row.customerUserId] : managers;
        for (const offset of QUOTE_OFFSETS[audience]) {
          const due = new Date(startsAt.getTime() - offset * 60_000);
          // Aceito depois desse ponto, o lembrete não faz sentido; o de 24h some na última hora.
          if (due > now || row.acceptedAt > due) continue;
          if (offset === 1440 && startsAt.getTime() - now.getTime() <= HOUR) continue;
          for (const userId of users) {
            const saved = (await this.notifications.preferences(userId)).find(
              (item) => item.notificationType === 'appointment_reminder' && item.channel === 'push',
            );
            const push =
              (saved?.enabled ?? true) &&
              (saved?.reminderOffsetsMinutes ?? [1440, 60]).includes(offset);
            const subject = audience === 'customer' ? 'Seu serviço' : 'Serviço';
            await this.deliver(
              [
                {
                  userId,
                  type: 'service_request_update',
                  critical: false,
                  title: offset === 60 ? `${subject} em 1 hora` : `${subject} em ${when}`,
                  body: `${row.categoryName}${audience === 'customer' && row.businessName ? ` · ${row.businessName}` : ''}: ${when}.`,
                  data: { route: `/requests/${row.requestId}`, subject: `quote:${row.requestId}` },
                  cityId: row.cityId,
                  deduplicationKey: `quote|${row.requestId}|${String(offset)}|${userId}|${startsAt.toISOString()}`,
                  expiresAt: startsAt,
                  channels: push ? ['push'] : [],
                  ignoreQuietHours: offset === 60,
                },
              ],
              now,
            );
          }
        }
      }
    }
  }

  private async endingPlans(now: Date): Promise<void> {
    const rows = await this.repo.endingSubscriptions(now, new Date(now.getTime() + 3 * DAY));
    await this.deliver(
      rows.map((row) => ({
        userId: row.userId,
        type: 'plan_update' as const,
        critical: false,
        title: 'Seu plano está perto de acabar',
        body: `Termina em ${whenLabel(row.endsAt, 'America/Sao_Paulo')} e não renova sozinho.`,
        data: { route: '/account/plan', subject: `subscription:${row.id}` },
        cityId: null,
        deduplicationKey: `plan_ending|${row.id}|${row.endsAt.toISOString()}`,
      })),
      now,
    );
  }
}
