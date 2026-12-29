import { Inject, Injectable } from '@nestjs/common';
import type {
  AvailabilityException,
  AvailabilityExceptionInput,
  BookingSettings,
  BookingSettingsInput,
  WeeklyHours,
  WeeklyHoursInput,
} from '@bora-marca/contracts';

import { decodeCursor } from '../../common/cursor.js';
import { notFound } from '../../common/errors.js';
import { type PageResult, toPage } from '../../common/page.js';
import type { DbOrTx } from '../../database/client.js';
import { AuditLogRepository } from '../audit/audit-log.repository.js';
import type { Actor } from '../authz/actor.js';
import { invalidCursor } from '../businesses/location/neighborhoods.errors.js';
import { BusinessAccess } from '../businesses/management/business-access.js';
import { AvailabilityRepository } from './availability.repository.js';
import { unknownStaff } from './scheduling.errors.js';
import { StaffRepository } from './staff.repository.js';
import { toLocalDateTime, zonedToUtc } from './zoned-time.js';

type RuleRow = Awaited<ReturnType<AvailabilityRepository['rules']>>[number];
type ExceptionRow = Awaited<ReturnType<AvailabilityRepository['insertException']>>;

const toHours = (
  staffId: string | null,
  timezone: string,
  rows: readonly RuleRow[],
): WeeklyHours => ({
  staffId,
  timezone,
  // `time` volta com segundos.
  intervals: rows.map((row) => ({
    weekday: row.weekday,
    start: row.startLocalTime.slice(0, 5),
    end: row.endLocalTime.slice(0, 5),
  })),
});

const toException = (row: ExceptionRow, timezone: string): AvailabilityException => ({
  id: row.id,
  staffId: row.staffMemberId,
  kind: row.kind,
  startsAt: row.startsAt.toISOString(),
  endsAt: row.endsAt.toISOString(),
  timezone,
  reason: row.reason,
});

/** Expediente semanal e bloqueios (FR-BOOKING-012). Bloquear nunca cancela reserva existente. */
@Injectable()
export class AvailabilityService {
  constructor(
    @Inject(AvailabilityRepository) private readonly repo: AvailabilityRepository,
    @Inject(StaffRepository) private readonly staff: StaffRepository,
    @Inject(BusinessAccess) private readonly access: BusinessAccess,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
  ) {}

  async hours(actor: Actor, businessId: string, staffId: string | null): Promise<WeeklyHours> {
    const business = await this.access.assertManages(actor, businessId);
    if (staffId && !(await this.staff.find(businessId, staffId))) throw notFound();
    return toHours(staffId, business.defaultTimezone, await this.repo.rules(businessId, staffId));
  }

  replaceHours(actor: Actor, businessId: string, input: WeeklyHoursInput): Promise<WeeklyHours> {
    return this.repo.transaction(async (tx) => {
      const business = await this.access.assertManages(actor, businessId, tx);
      const { staffId } = input;
      await this.assertStaff(businessId, staffId, tx);
      const timezone = business.defaultTimezone;
      const before = toHours(staffId, timezone, await this.repo.rules(businessId, staffId, tx));
      await this.repo.replaceRules(
        businessId,
        staffId,
        input.intervals.map((item) => ({
          businessId,
          staffMemberId: staffId,
          weekday: item.weekday,
          startLocalTime: item.start,
          endLocalTime: item.end,
          timezone,
        })),
        tx,
      );
      const after = toHours(staffId, timezone, await this.repo.rules(businessId, staffId, tx));
      await this.record(
        actor,
        'availability_hours_replaced',
        staffId ?? businessId,
        before,
        after,
        tx,
      );
      return { ...after, outsideAppointments: await this.outside(businessId, after, tx) };
    });
  }

  async settings(actor: Actor, businessId: string): Promise<BookingSettings> {
    await this.access.assertManages(actor, businessId);
    const { business, hasItem, hasHours } = await this.repo.readiness(businessId);
    if (!business) throw notFound();
    const missing = [
      ...(hasItem ? [] : ['item' as const]),
      ...(hasHours ? [] : ['hours' as const]),
      ...(business.enabled ? [] : ['tool' as const]),
    ];
    return {
      minNoticeMinutes: business.minNoticeMinutes as BookingSettings['minNoticeMinutes'],
      missing,
    };
  }

  async saveSettings(
    actor: Actor,
    businessId: string,
    input: BookingSettingsInput,
  ): Promise<BookingSettings> {
    const before = await this.settings(actor, businessId);
    await this.repo.transaction(async (tx) => {
      await this.access.assertManages(actor, businessId, tx);
      await this.repo.setMinNotice(businessId, input.minNoticeMinutes, tx);
      await this.record(
        actor,
        'booking_settings_updated',
        businessId,
        { minNoticeMinutes: before.minNoticeMinutes },
        input,
        tx,
      );
    });
    return { ...before, minNoticeMinutes: input.minNoticeMinutes };
  }

  /** Reservas futuras de quem segue este expediente e não cabem mais nele. */
  private async outside(businessId: string, hours: WeeklyHours, tx: DbOrTx): Promise<number> {
    const own = await this.repo.staffWithRules(businessId, tx);
    const follows = (staffId: string | null) =>
      hours.staffId ? staffId === hours.staffId : staffId === null || !own.has(staffId);
    const upcoming = await this.repo.upcoming(businessId, new Date(), tx);
    // Sem horário próprio, o profissional volta a seguir o padrão: nada a avisar aqui.
    if (hours.staffId && hours.intervals.length === 0) return 0;
    return upcoming.filter((item) => {
      if (!follows(item.staffMemberId)) return false;
      const [date = '', start = ''] = toLocalDateTime(item.startsAt, hours.timezone).split('T');
      const end = toLocalDateTime(item.endsAt, hours.timezone).slice(11, 16);
      const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
      return !hours.intervals.some(
        (rule) => rule.weekday === weekday && rule.start <= start && end <= rule.end,
      );
    }).length;
  }

  async exceptions(
    actor: Actor,
    businessId: string,
    limit: number,
    cursor: string | undefined,
  ): Promise<PageResult<AvailabilityException>> {
    const after = cursor ? decodeCursor(cursor) : null;
    if (cursor && !after) throw invalidCursor();
    const business = await this.access.assertManages(actor, businessId);
    const rows = await this.repo.pageExceptions(businessId, new Date(), limit, after);
    return toPage(rows, limit, (row) => ({ at: row.startsAt, id: row.id })).map((row) =>
      toException(row, business.defaultTimezone),
    );
  }

  addException(
    actor: Actor,
    businessId: string,
    input: AvailabilityExceptionInput,
  ): Promise<AvailabilityException> {
    return this.repo.transaction(async (tx) => {
      const business = await this.access.assertManages(actor, businessId, tx);
      await this.assertStaff(businessId, input.staffId, tx);
      const timezone = business.defaultTimezone;
      const row = await this.repo.insertException(
        {
          businessId,
          staffMemberId: input.staffId,
          kind: input.kind,
          startsAt: zonedToUtc(input.startsAt, timezone),
          endsAt: zonedToUtc(input.endsAt, timezone),
          reason: input.reason,
        },
        tx,
      );
      const after = toException(row, timezone);
      await this.record(actor, 'availability_exception_created', row.id, undefined, after, tx);
      if (row.kind !== 'closed') return after;
      const inside = (await this.repo.upcoming(businessId, new Date(), tx)).filter(
        (item) =>
          (row.staffMemberId === null || item.staffMemberId === row.staffMemberId) &&
          item.startsAt < row.endsAt &&
          item.endsAt > row.startsAt,
      );
      return { ...after, outsideAppointments: inside.length };
    });
  }

  removeException(
    actor: Actor,
    businessId: string,
    exceptionId: string,
  ): Promise<AvailabilityException> {
    return this.repo.transaction(async (tx) => {
      const business = await this.access.assertManages(actor, businessId, tx);
      const row = await this.repo.deleteException(businessId, exceptionId, tx);
      if (!row) throw notFound();
      const before = toException(row, business.defaultTimezone);
      await this.record(actor, 'availability_exception_removed', row.id, before, undefined, tx);
      return before;
    });
  }

  private async assertStaff(businessId: string, staffId: string | null, tx: DbOrTx) {
    if (staffId && !(await this.staff.find(businessId, staffId, tx))) throw unknownStaff();
  }

  private record(
    actor: Actor,
    action: string,
    targetId: string,
    before: object | undefined,
    after: object | undefined,
    tx: DbOrTx,
  ): Promise<void> {
    return this.audit.record(
      {
        actorUserId: actor.userId,
        actorType: 'user',
        action,
        targetType: 'availability',
        targetId,
        before,
        after,
      },
      tx,
    );
  }
}
