import { Inject, Injectable } from '@nestjs/common';
import {
  type BookingRestrictionRules,
  DEFAULT_BOOKING_RESTRICTION_RULES,
} from '@bora-marca/contracts';
import { and, eq, gte } from 'drizzle-orm';

import { DomainError } from '../../../common/errors.js';
import { DATABASE, type Database, type DbOrTx } from '../../../database/client.js';
import {
  appointments,
  appointmentStatusHistory,
  bookingRestrictionRules,
} from '../../../database/schema/index.js';
import { AuditLogRepository } from '../../audit/audit-log.repository.js';
import type { Actor } from '../../authz/actor.js';

const DAY = 86_400_000;

const dateText = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

/**
 * Pausa temporária de novas reservas para quem cancela ou falta demais (TASK-023). É derivada do histórico, sem
 * estado próprio: a pausa dura `pauseDays` a partir do último cancelamento ou ausência que completou o limite.
 * Os números ficam em `booking_restriction_rules` (admin); sem linha valem os padrões do contrato.
 */
@Injectable()
export class BookingRestrictions {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
  ) {}

  async rules(db: DbOrTx = this.db): Promise<BookingRestrictionRules> {
    const [row] = await db.select().from(bookingRestrictionRules);
    if (!row) return DEFAULT_BOOKING_RESTRICTION_RULES;
    return {
      enabled: row.enabled,
      cancellationThreshold: row.cancellationThreshold,
      cancellationWindowDays: row.cancellationWindowDays,
      noShowThreshold: row.noShowThreshold,
      noShowWindowDays: row.noShowWindowDays,
      pauseDays: row.pauseDays,
    };
  }

  async save(actor: Actor, rules: BookingRestrictionRules): Promise<BookingRestrictionRules> {
    await this.db.transaction(async (tx) => {
      await tx
        .insert(bookingRestrictionRules)
        .values({ id: 1, ...rules, updatedByUserId: actor.userId, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: bookingRestrictionRules.id,
          set: { ...rules, updatedByUserId: actor.userId, updatedAt: new Date() },
        });
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'admin',
          action: 'booking_restriction_rules_changed',
          targetType: 'booking_restriction_rules',
          targetId: '00000000-0000-0000-0000-000000000001',
          after: rules,
        },
        tx,
      );
    });
    return rules;
  }

  /** Até quando as novas reservas do cliente estão pausadas; `null` se não estão. */
  async blockedUntil(userId: string, now: Date): Promise<Date | null> {
    const rules = await this.rules();
    if (!rules.enabled) return null;
    const cancels = await this.times(userId, 'cancelled', rules.cancellationWindowDays, now);
    const noShows = await this.times(userId, 'no_show', rules.noShowWindowDays, now);
    const untils = [
      this.until(cancels, rules.cancellationThreshold, rules.pauseDays),
      this.until(noShows, rules.noShowThreshold, rules.pauseDays),
    ].filter((value): value is Date => value !== null && value > now);
    return untils.length ? new Date(Math.max(...untils.map((value) => value.getTime()))) : null;
  }

  /** Recusa a nova reserva e registra o bloqueio na auditoria. */
  async assertAllowed(actor: Actor, now = new Date()): Promise<void> {
    const until = await this.blockedUntil(actor.userId, now);
    if (!until) return;
    await this.audit.record({
      actorUserId: actor.userId,
      actorType: 'user',
      action: 'booking_blocked_by_restriction',
      targetType: 'user',
      targetId: actor.userId,
      after: { until: until.toISOString() },
    });
    throw new DomainError(
      'booking_restricted',
      `Você cancelou ou faltou em horários demais nos últimos dias, por isso novas marcações estão pausadas. Você pode marcar de novo a partir de ${dateText.format(until)}.`,
    );
  }

  private until(times: readonly Date[], threshold: number, pauseDays: number): Date | null {
    if (times.length < threshold) return null;
    const latest = Math.max(...times.map((value) => value.getTime()));
    return new Date(latest + pauseDays * DAY);
  }

  /** Quando o próprio cliente cancelou, ou quando o profissional registrou a ausência do cliente. */
  private async times(
    userId: string,
    status: 'cancelled' | 'no_show',
    windowDays: number,
    now: Date,
  ): Promise<Date[]> {
    const since = new Date(now.getTime() - windowDays * DAY);
    const rows = await this.db
      .select({ at: appointmentStatusHistory.createdAt })
      .from(appointmentStatusHistory)
      .innerJoin(appointments, eq(appointments.id, appointmentStatusHistory.appointmentId))
      .where(
        and(
          eq(appointments.customerUserId, userId),
          eq(appointmentStatusHistory.toStatus, status),
          gte(appointmentStatusHistory.createdAt, since),
          status === 'cancelled'
            ? eq(appointmentStatusHistory.changedByUserId, userId)
            : eq(appointments.noShowParty, 'customer'),
        ),
      );
    return rows.map((row) => row.at);
  }
}
