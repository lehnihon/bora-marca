import { Inject, Injectable } from '@nestjs/common';
import type {
  Agenda,
  AgendaQuery,
  Appointment,
  AppointmentAction,
  BookingDaysQuery,
  BookingOptions,
  CreateAppointment,
  Slot,
  SlotQuery,
  AppointmentStatus,
} from '@bora-marca/contracts';
import { BOOKING_HORIZON_DAYS, cartLabel, formatCartParam } from '@bora-marca/contracts';

import { fieldInvalid, idempotencyKeyReused, notFound } from '../../../common/errors.js';
import type { DbOrTx } from '../../../database/client.js';
import type { Actor } from '../../authz/actor.js';
import { NotificationPipeline } from '../../notifications/notification-pipeline.js';
import { CatalogPhotosService } from '../../catalog/photos/catalog-photos.service.js';
import { toLocalDateTime, zonedToUtc } from '../zoned-time.js';
import { type TrackingEnd, TrackingSessions } from '../../tracking/tracking-sessions.js';
import { AppointmentNotices } from './appointment-notices.js';
import { addDays, BookingAvailability } from './booking-availability.js';
import { BookingCart, type Cart } from './booking-cart.js';
import { BookingViews } from './booking-views.js';
import {
  actionNotAllowed,
  futureLimit,
  priceChanged,
  sameProviderLimit,
  slotTaken,
  staffUnavailable,
  unbookable,
} from './booking.errors.js';
import { type AppointmentRow, BookingRepository } from './booking.repository.js';
import { BookingRestrictions } from './booking-restrictions.js';
import { allowedActions, type Role, TRANSITIONS, type TransitionAction } from './lifecycle.js';

const DAY = 86_400_000;
const earliest = (...dates: Date[]) => new Date(Math.min(...dates.map((date) => date.getTime())));

/** Código do PostgreSQL, mesmo embrulhado pelo driver. */
function pgCode(error: unknown): unknown {
  const found = error as { code?: unknown; cause?: { code?: unknown } } | null;
  return found?.cause?.code ?? found?.code;
}

/** Reservas futuras que um cliente pode ter ao mesmo tempo. */
const FUTURE_LIMIT = 3;

const TRACKING_END: Partial<Record<AppointmentStatus, TrackingEnd>> = {
  in_progress: 'arrived',
  completed: 'completed',
  cancelled: 'cancelled',
  no_show: 'cancelled',
};

const toLine = ({ item, quantity, durationMinutes }: Cart['lines'][number]) => ({
  itemId: item.id,
  itemNameSnapshot: item.name,
  quantity,
  durationMinutesSnapshot: durationMinutes,
  priceTypeSnapshot: item.priceType,
  priceMinMinorSnapshot: item.priceMinMinor,
  priceMaxMinorSnapshot: item.priceMaxMinor,
  priceNoteSnapshot: item.priceNote,
});

const sameCart = (
  saved: readonly { itemId: string; quantity: number }[],
  sent: CreateAppointment['items'],
) =>
  formatCartParam([...saved].sort((a, b) => a.itemId.localeCompare(b.itemId))) ===
  formatCartParam([...sent].sort((a, b) => a.itemId.localeCompare(b.itemId)));

@Injectable()
export class BookingService {
  constructor(
    @Inject(BookingRepository) private readonly repo: BookingRepository,
    @Inject(BookingAvailability) private readonly availability: BookingAvailability,
    @Inject(BookingViews) private readonly views: BookingViews,
    @Inject(AppointmentNotices) private readonly notices: AppointmentNotices,
    @Inject(NotificationPipeline) private readonly pipeline: NotificationPipeline,
    @Inject(BookingRestrictions) private readonly restrictions: BookingRestrictions,
    @Inject(TrackingSessions) private readonly tracking: TrackingSessions,
    @Inject(BookingCart) private readonly carts: BookingCart,
    @Inject(CatalogPhotosService) private readonly photos: CatalogPhotosService,
  ) {}

  async options(slug: string): Promise<BookingOptions> {
    const { business, timezone } = await this.open(slug);
    const offered = await this.carts.offered(business.id);
    const photos = await this.photos.forProfile(business.id, new Map());
    const contact = business.publicSourceOptOutAt === null && business.whatsappEnabled;
    const phone = contact ? business.phoneE164 : null;
    return {
      businessSlug: business.slug,
      businessName: business.name,
      timezone,
      whatsappUrl: phone ? `https://wa.me/${phone.replace(/\D/g, '')}` : null,
      items: await Promise.all(
        offered.map(async (item) => ({
          id: item.id,
          name: item.name,
          description: item.description,
          photoUrl: photos.get(item.id)?.urls[0] ?? null,
          action: item.action === 'order' ? ('order' as const) : ('book' as const),
          durationMinutes: item.action === 'book' ? (item.durationMinutes ?? 0) : 0,
          priceType: item.priceType,
          priceMinMinor: item.priceMinMinor,
          priceMaxMinor: item.priceMaxMinor,
          priceNote: item.priceNote,
          currency: item.currency,
          cancellationPolicy: item.cancellationPolicyText,
          fulfillment: item.fulfillmentMode ?? 'at_business',
          staff: item.action === 'book' ? await this.repo.itemStaff(item.id) : [],
        })),
      ),
    };
  }

  async slots(slug: string, query: SlotQuery): Promise<Slot[]> {
    const { business, timezone } = await this.open(slug);
    const cart = await this.carts.resolve(business.id, query.items);
    const today = toLocalDateTime(new Date(), timezone).slice(0, 10);
    if (query.date < today || query.date > addDays(today, BOOKING_HORIZON_DAYS)) return [];
    return this.repo.transaction(async (tx) => {
      const found = new Set<number>();
      for (const staffId of await this.carts.candidates(cart, query.staffId ?? null, tx)) {
        const slots = await this.availability.slots(
          { businessId: business.id, timezone, staffId },
          query.date,
          cart.length,
          tx,
        );
        for (const slot of slots) found.add(slot.getTime());
      }
      return [...found]
        .sort((a, b) => a - b)
        .map((value) => ({
          startsAt: new Date(value).toISOString(),
          localStart: toLocalDateTime(new Date(value), timezone),
        }));
    });
  }

  /** Datas com horário livre, pela mesma regra de `slots`, para o calendário. */
  async days(slug: string, query: BookingDaysQuery): Promise<string[]> {
    const { business, timezone } = await this.open(slug);
    const cart = await this.carts.resolve(business.id, query.items);
    const today = toLocalDateTime(new Date(), timezone).slice(0, 10);
    const horizon = addDays(today, BOOKING_HORIZON_DAYS);
    const first = query.from > today ? query.from : today;
    const last = query.to < horizon ? query.to : horizon;
    if (first > last) return [];
    return this.repo.transaction(async (tx) => {
      const found = new Set<string>();
      for (const staffId of await this.carts.candidates(cart, query.staffId ?? null, tx)) {
        const range = await this.availability.range(
          { businessId: business.id, timezone, staffId },
          first,
          last,
          cart.length,
          tx,
        );
        for (const [date, slots] of range) if (slots.length > 0) found.add(date);
      }
      return [...found].sort();
    });
  }

  async create(actor: Actor, input: CreateAppointment, key: string): Promise<Appointment> {
    let row: AppointmentRow;
    await this.restrictions.assertAllowed(actor);
    try {
      row = await this.insert(actor, input, key);
    } catch (error) {
      // Exclusão: outro horário sobreposto venceu. Unicidade: a mesma chave chegou em paralelo.
      if (pgCode(error) === '23P01') throw slotTaken();
      if (pgCode(error) !== '23505') throw error;
      row = await this.insert(actor, input, key);
    }
    this.pipeline.kick();
    return this.views.one(row, 'customer');
  }

  async mine(actor: Actor): Promise<Appointment[]> {
    return this.views.many(await this.repo.forCustomer(actor.userId), 'customer');
  }

  async get(actor: Actor, id: string): Promise<Appointment> {
    const row = await this.repo.find(id);
    if (!row) throw notFound();
    return this.views.one(row, await this.views.roleOf(actor, row));
  }

  async transition(
    actor: Actor,
    id: string,
    action: TransitionAction,
    reason: string | null,
    consentVersion?: string,
  ): Promise<Appointment> {
    return this.change(actor, id, async (row, role, tx) => {
      const target = TRANSITIONS[action].to;
      // Repetir a mesma ação não duplica efeito.
      if (row.status === target && TRANSITIONS[action].by.includes(role)) return row;
      this.assertAllowed(row, role, action);
      const now = new Date();
      if (action === 'confirm' && row.expiresAt && row.expiresAt <= now) throw actionNotAllowed();
      const updated = await this.repo.update(
        row,
        {
          status: target,
          ...(action === 'confirm' ? { confirmedAt: now, expiresAt: null } : {}),
          ...(action === 'cancel' || action === 'reject' ? { cancellationReason: reason } : {}),
          ...(action === 'cancel' ? { cancelledAt: now } : {}),
          ...(action === 'complete' ? { completedAt: now } : {}),
          ...(action === 'no_show'
            ? { noShowParty: role === 'provider' ? 'customer' : 'provider' }
            : {}),
        },
        tx,
      );
      await this.record(row, updated, actor, reason, tx);
      const source = { appointmentId: row.id };
      if (action === 'on_the_way' && consentVersion) {
        await this.tracking.start(source, actor.userId, consentVersion, tx);
      }
      const ended = TRACKING_END[target];
      if (ended) await this.tracking.close(source, ended, tx);
      if (target !== 'confirmed' && target !== 'on_the_way') {
        await this.notices.cancelReminders(row.id, tx);
      }
      if (target !== 'confirmed') {
        await this.repo.closeProposals(row.id, 'cancelled', actor.userId, tx);
      }
      if (action === 'confirm') await this.notices.scheduleReminders(updated, tx);
      const other = await this.counterpart(updated, role, tx);
      if (action === 'confirm') await this.notices.critical('confirmed', updated, other, tx);
      if (action === 'reject') await this.notices.critical('rejected', updated, other, tx);
      if (action === 'cancel') await this.notices.critical('cancelled', updated, other, tx);
      if (target === 'on_the_way') await this.notices.critical('on_the_way', updated, other, tx);
      if (target === 'in_progress') await this.notices.critical('started', updated, other, tx);
      if (action === 'complete') await this.notices.critical('completed', updated, other, tx);
      if (action === 'no_show') await this.notices.critical('no_show', updated, other, tx);
      return updated;
    });
  }

  async propose(actor: Actor, id: string, localStart: string): Promise<Appointment> {
    return this.change(actor, id, async (row, role, tx) => {
      this.assertAllowed(row, role, 'reschedule');
      const startsAt = zonedToUtc(localStart, row.businessTimezone);
      const pending = await this.repo.pendingProposal(row.id, tx);
      if (
        pending?.proposedByRole === role &&
        pending.proposedStartsAt.getTime() === startsAt.getTime()
      ) {
        return row;
      }
      if (startsAt.getTime() === row.startsAt.getTime()) {
        throw fieldInvalid('startsAt', 'same_time', 'Escolha um horário diferente do atual.');
      }
      await this.assertOpenSlot(row, startsAt, tx, role !== 'customer');
      await this.repo.closeProposals(row.id, 'cancelled', actor.userId, tx);
      await this.repo.insertProposal(
        {
          appointmentId: row.id,
          proposedByUserId: actor.userId,
          proposedByRole: role,
          proposedStartsAt: startsAt,
          proposedEndsAt: this.endOf(row, startsAt),
          proposedStaffMemberId: row.staffMemberId,
          expiresAt: earliest(new Date(Date.now() + DAY), row.startsAt, startsAt),
        },
        tx,
      );
      const updated = await this.repo.update(row, {}, tx);
      await this.notices.critical(
        'reschedule_proposed',
        { ...updated, startsAt },
        await this.counterpart(updated, role, tx),
        tx,
      );
      return updated;
    });
  }

  async decide(actor: Actor, id: string, accept: boolean): Promise<Appointment> {
    return this.change(actor, id, async (row, role, tx) => {
      this.assertAllowed(row, role, 'decide_reschedule');
      const proposal = await this.repo.pendingProposal(row.id, tx);
      if (!proposal || proposal.proposedByRole === role) throw actionNotAllowed();
      await this.repo.closeProposals(row.id, accept ? 'accepted' : 'rejected', actor.userId, tx);
      if (!accept) {
        const unchanged = await this.repo.update(row, {}, tx);
        await this.notices.critical(
          'reschedule_rejected',
          unchanged,
          await this.counterpart(unchanged, role, tx),
          tx,
        );
        return unchanged;
      }
      const startsAt = proposal.proposedStartsAt;
      await this.repo.lockCapacity(row.businessId, tx);
      await this.assertOpenSlot(row, startsAt, tx, true);
      // Cliente aceitar o horário proposto por quem atende já confirma o pedido.
      const confirms = row.status === 'pending_provider' && role === 'customer';
      const pending = row.status === 'pending_provider' && !confirms;
      const updated = await this.repo.update(
        row,
        {
          startsAt,
          endsAt: proposal.proposedEndsAt,
          ...(confirms ? { status: 'confirmed', confirmedAt: new Date(), expiresAt: null } : {}),
          ...(pending ? { expiresAt: earliest(row.expiresAt ?? startsAt, startsAt) } : {}),
        },
        tx,
      );
      await this.record(row, updated, actor, 'Horário remarcado', tx);
      await this.notices.cancelReminders(row.id, tx);
      if (updated.status === 'confirmed') await this.notices.scheduleReminders(updated, tx);
      await this.notices.critical(
        'rescheduled',
        updated,
        await this.counterpart(updated, role, tx),
        tx,
      );
      return updated;
    });
  }

  async reassign(actor: Actor, id: string, staffId: string): Promise<Appointment> {
    return this.change(actor, id, async (row, role, tx) => {
      const member = await this.repo.membership(actor.userId, row.businessId, tx);
      if (member?.role !== 'owner' && member?.role !== 'manager') throw actionNotAllowed();
      this.assertAllowed(row, role, 'reassign');
      if (row.staffMemberId === staffId) return row;
      let staff: { name: string } | undefined;
      for (const line of await this.repo.lines([row.id], tx)) {
        if (line.durationMinutesSnapshot === 0) continue;
        staff = (await this.repo.itemStaff(line.itemId, tx)).find((item) => item.id === staffId);
        if (!staff) break;
      }
      if (!staff) throw staffUnavailable();
      await this.repo.lockCapacity(row.businessId, tx);
      const capacity = {
        businessId: row.businessId,
        timezone: row.businessTimezone,
        staffId,
        except: row.id,
      };
      if (!(await this.availability.isFree(capacity, row.startsAt, row.endsAt, tx))) {
        throw slotTaken();
      }
      const before = await this.notices.providers(row, tx);
      const updated = await this.repo.update(
        row,
        { staffMemberId: staffId, staffNameSnapshot: staff.name },
        tx,
      );
      await this.repo.closeProposals(row.id, 'cancelled', actor.userId, tx);
      await this.record(row, updated, actor, 'Profissional alterado', tx);
      await this.notices.cancelReminders(row.id, tx, 'provider');
      if (updated.status === 'confirmed') {
        await this.notices.scheduleReminders(updated, tx, ['provider']);
      }
      const recipients = [
        row.customerUserId,
        ...before,
        ...(await this.notices.providers(updated, tx)),
      ].filter((userId) => userId !== actor.userId);
      await this.notices.critical('reassigned', updated, recipients, tx);
      return updated;
    });
  }

  async reportPaid(actor: Actor, id: string): Promise<Appointment> {
    return this.change(actor, id, async (row, role, tx) => {
      if (row.paymentStatus === 'reported_paid') return row;
      this.assertAllowed(row, role, 'report_paid');
      return this.repo.update(
        row,
        {
          paymentStatus: 'reported_paid',
          paymentReportedByUserId: actor.userId,
          paymentReportedAt: new Date(),
        },
        tx,
      );
    });
  }

  async dispute(actor: Actor, id: string, reason: string): Promise<Appointment> {
    return this.change(actor, id, async (row, role, tx) => {
      if (role === 'customer' && row.disputeOpenedAt) return row;
      this.assertAllowed(row, role, 'dispute');
      const updated = await this.repo.update(
        row,
        {
          disputeReason: reason,
          disputeOpenedByUserId: actor.userId,
          disputeOpenedAt: new Date(),
        },
        tx,
      );
      await this.record(row, updated, actor, 'Conclusão contestada', tx);
      await this.notices.critical(
        'disputed',
        updated,
        await this.notices.providers(updated, tx),
        tx,
      );
      return updated;
    });
  }

  async agenda(actor: Actor, businessId: string, query: AgendaQuery): Promise<Agenda> {
    const member = await this.repo.membership(actor.userId, businessId);
    const found = await this.repo.business(businessId);
    if (!member || !found) throw notFound();
    const canSeeAll = member.role === 'owner' || member.role === 'manager';
    const staff = await this.repo.staff(businessId);
    const own = staff.filter((item) => item.userId === actor.userId).map((item) => item.id);
    const staffIds = !canSeeAll || query.mine ? own : query.staffId ? [query.staffId] : undefined;
    const rows = await this.repo.inRange(
      businessId,
      zonedToUtc(`${query.from}T00:00`, found.timezone),
      zonedToUtc(`${addDays(query.from, query.days)}T00:00`, found.timezone),
      {
        staffIds,
        status: query.status,
        itemId: query.itemId,
        locationId: query.locationId,
      },
    );
    const options = await this.repo.agendaOptions(businessId);
    return {
      businessName: found.business.name,
      timezone: found.timezone,
      canSeeAll,
      staff: staff
        .filter((item) => canSeeAll || own.includes(item.id))
        .map((item) => ({ id: item.id, name: item.displayName })),
      ...options,
      operationalAlerts: canSeeAll ? member.operationalAlerts : null,
      appointments: await this.views.many(rows, 'provider'),
    };
  }

  async setOperationalAlerts(actor: Actor, businessId: string, enabled: boolean) {
    const member = await this.repo.membership(actor.userId, businessId);
    if (!member || (member.role !== 'owner' && member.role !== 'manager')) throw notFound();
    await this.repo.setOperationalAlerts(actor.userId, businessId, enabled);
    return { enabled };
  }

  /** Trava o agendamento, resolve o papel e aplica a mudança numa transação. */
  private async change(
    actor: Actor,
    id: string,
    apply: (row: AppointmentRow, role: Role, tx: DbOrTx) => Promise<AppointmentRow>,
  ): Promise<Appointment> {
    let result: { row: AppointmentRow; role: Role };
    try {
      result = await this.repo.transaction(async (tx) => {
        const row = await this.repo.lock(id, tx);
        if (!row) throw notFound();
        const role = await this.views.roleOf(actor, row, tx);
        return { row: await apply(row, role, tx), role };
      });
    } catch (error) {
      if (pgCode(error) === '23P01') throw slotTaken();
      throw error;
    }
    this.pipeline.kick();
    return this.views.one(result.row, result.role);
  }

  private insert(actor: Actor, input: CreateAppointment, key: string): Promise<AppointmentRow> {
    return this.repo.transaction(async (tx) => {
      const found = await this.repo.openBusiness({ slug: input.businessSlug }, tx);
      if (!found) throw notFound();
      const { business, timezone } = found;
      const startsAt = new Date(input.startsAt);

      const previous = await this.repo.byKey(actor.userId, key, tx);
      if (previous) {
        const same =
          previous.startsAt.getTime() === startsAt.getTime() &&
          sameCart(await this.repo.lines([previous.id], tx), input.items);
        if (!same) throw idempotencyKeyReused();
        return previous;
      }

      if (await this.repo.membership(actor.userId, business.id, tx)) {
        throw unbookable();
      }
      const cart = await this.carts.resolve(business.id, input.items, tx);
      // Sem nada com duração o caminho é o pedido, que o negócio confirma.
      const [service] = cart.timed;
      if (!service) throw unbookable();
      const total = cart.summary.priceMinMinor;
      if (input.expectedTotalMinor !== undefined && input.expectedTotalMinor !== total) {
        throw priceChanged();
      }
      const date = toLocalDateTime(startsAt, timezone).slice(0, 10);
      if (
        date > addDays(toLocalDateTime(new Date(), timezone).slice(0, 10), BOOKING_HORIZON_DAYS)
      ) {
        throw slotTaken();
      }

      // Depois desta trava, outra reserva do mesmo cliente já está visível.
      const active = await this.repo.activeFor(actor.userId, new Date(), tx);
      if (active.length >= FUTURE_LIMIT) throw futureLimit();
      const holds = (staffId: string | null) =>
        active.some((item) =>
          staffId
            ? item.staffMemberId === staffId
            : item.businessId === business.id && item.staffMemberId === null,
        );

      let chosen: string | null | undefined;
      let held = false;
      for (const staffId of await this.carts.candidates(cart, input.staffId, tx)) {
        if (holds(staffId)) {
          held = true;
          continue;
        }
        await this.repo.lockCapacity(business.id, tx);
        const slots = await this.availability.slots(
          { businessId: business.id, timezone, staffId },
          date,
          cart.length,
          tx,
        );
        if (slots.some((slot) => slot.getTime() === startsAt.getTime())) {
          chosen = staffId;
          break;
        }
      }
      if (chosen === undefined) throw held ? sameProviderLimit() : slotTaken();

      const customer = await this.repo.customer(actor.userId, tx);
      const location =
        service.item.fulfillmentMode === 'at_business'
          ? await this.repo.primaryLocation(business.id, tx)
          : undefined;
      const staffName = chosen
        ? (await this.repo.itemStaff(service.item.id, tx)).find((item) => item.id === chosen)?.name
        : undefined;
      const row = await this.repo.insert(
        {
          cityId: business.cityId,
          businessId: business.id,
          itemId: service.item.id,
          customerUserId: actor.userId,
          staffMemberId: chosen,
          status: 'confirmed',
          bookingMode: 'instant',
          confirmedAt: new Date(),
          startsAt,
          endsAt: new Date(startsAt.getTime() + cart.length * 60_000),
          businessTimezone: timezone,
          itemNameSnapshot: cartLabel(
            cart.lines.map((line) => ({ name: line.item.name, quantity: line.quantity })),
          ),
          durationMinutesSnapshot: cart.summary.durationMinutes,
          bufferMinutesSnapshot: cart.length - cart.summary.durationMinutes,
          priceTypeSnapshot: cart.summary.priceType,
          priceMinMinorSnapshot: cart.summary.priceMinMinor,
          priceMaxMinorSnapshot: cart.summary.priceMaxMinor,
          priceNoteSnapshot: cart.lines.length === 1 ? service.item.priceNote : null,
          currency: service.item.currency,
          businessNameSnapshot: business.name,
          customerNameSnapshot: customer?.displayName ?? customer?.name ?? 'Cliente',
          customerPhoneSnapshot: customer?.phone ?? null,
          staffNameSnapshot: staffName ?? null,
          cancellationPolicySnapshot:
            cart.timed.find((line) => line.item.cancellationPolicyText)?.item
              .cancellationPolicyText ?? null,
          locationId: location?.id ?? null,
          locationAddressSnapshot: location
            ? [location.addressLine1, location.addressLine2, location.district, location.city]
                .filter(Boolean)
                .join(', ') || null
            : null,
          customerNotes: input.notes,
          paymentMethod: input.paymentMethod,
          idempotencyKey: key,
        },
        tx,
      );
      await this.repo.insertLines(row.id, cart.lines.map(toLine), tx);
      await this.repo.history(
        { appointmentId: row.id, toStatus: row.status, changedByUserId: actor.userId },
        tx,
      );
      await this.notices.scheduleReminders(row, tx);
      await this.notices.critical('booked', row, await this.notices.providers(row, tx), tx);
      await this.notices.critical('confirmed', row, [row.customerUserId], tx);
      return row;
    });
  }

  private async open(slug: string) {
    const found = await this.repo.openBusiness({ slug });
    if (!found) throw notFound();
    return found;
  }

  private endOf(row: AppointmentRow, startsAt: Date): Date {
    return new Date(startsAt.getTime() + (row.endsAt.getTime() - row.startsAt.getTime()));
  }

  private async assertOpenSlot(
    row: AppointmentRow,
    startsAt: Date,
    tx: DbOrTx,
    ignoreNotice: boolean,
  ): Promise<void> {
    const slots = await this.availability.slots(
      {
        businessId: row.businessId,
        timezone: row.businessTimezone,
        staffId: row.staffMemberId,
        except: row.id,
        ignoreNotice,
      },
      toLocalDateTime(startsAt, row.businessTimezone).slice(0, 10),
      (row.endsAt.getTime() - row.startsAt.getTime()) / 60_000,
      tx,
    );
    if (!slots.some((slot) => slot.getTime() === startsAt.getTime())) throw slotTaken();
  }

  private assertAllowed(row: AppointmentRow, role: Role, action: AppointmentAction): void {
    const allowed = allowedActions({
      status: row.status,
      role,
      startsAt: row.startsAt,
      now: new Date(),
      // A existência da proposta é conferida depois, sob o mesmo lock.
      proposalByOther: true,
      hasStaff: row.staffMemberId !== null,
      disputed: row.disputeOpenedAt !== null,
      paymentPending: row.paymentStatus === 'pending',
    });
    if (!allowed.includes(action)) throw actionNotAllowed();
  }

  private async record(
    before: AppointmentRow,
    after: AppointmentRow,
    actor: Actor,
    reason: string | null,
    tx: DbOrTx,
  ): Promise<void> {
    await this.repo.history(
      {
        appointmentId: after.id,
        fromStatus: before.status,
        toStatus: after.status,
        changedByUserId: actor.userId,
        reason,
      },
      tx,
    );
  }

  /** A outra parte: quem atende quando o cliente age, e o cliente quando quem atende age. */
  private async counterpart(row: AppointmentRow, role: Role, tx: DbOrTx): Promise<string[]> {
    return role === 'customer' ? this.notices.providers(row, tx) : [row.customerUserId];
  }
}
