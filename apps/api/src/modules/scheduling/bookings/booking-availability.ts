import { Inject, Injectable } from '@nestjs/common';

import type { DbOrTx } from '../../../database/client.js';
import { zonedToUtc } from '../zoned-time.js';
import { BookingRepository } from './booking.repository.js';
import { openSlots, type Range } from './slots.js';

export const addDays = (date: string, days: number) =>
  new Date(Date.parse(`${date}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

export interface Capacity {
  readonly businessId: string;
  readonly timezone: string;
  /** `null`: capacidade geral do negócio (serviço sem profissional). */
  readonly staffId: string | null;
  /** Reserva ignorada na checagem, para remarcar a própria. */
  readonly except?: string;
}

const appliesTo = (staffId: string | null) => (item: { staffMemberId: string | null }) =>
  item.staffMemberId === null || item.staffMemberId === staffId;

export type Schedules = Awaited<ReturnType<BookingRepository['schedules']>>;

/** Instantes que cobrem as datas, com folga para o que atravessa a meia-noite. */
export const interval = (first: string, last: string, timezone: string) => ({
  from: zonedToUtc(`${first}T00:00`, timezone),
  to: zonedToUtc(`${addDays(last, 2)}T00:00`, timezone),
});

export function datesBetween(first: string, last: string): string[] {
  const dates: string[] = [];
  for (let date = first; date <= last; date = addDays(date, 1)) dates.push(date);
  return dates;
}

const range = (item: { startsAt: Date; endsAt: Date }): Range => ({
  start: item.startsAt,
  end: item.endsAt,
});

/**
 * Horários livres de uma data, a partir do que já foi lido. É o único cálculo: reserva, calendário e
 * consulta por categoria passam por aqui.
 */
export function dayCalculator(
  schedules: Schedules,
  capacity: Capacity,
  durationMinutes: number,
  now = new Date(),
): (date: string) => Date[] {
  const { businessId, timezone, staffId, except } = capacity;
  const mine = (item: { businessId: string }) => item.businessId === businessId;
  // Os atendimentos saem da unidade principal: regra de outra unidade não abre horário.
  const primary = schedules.locations.find(mine);
  const rules = schedules.rules.filter(
    (rule) => mine(rule) && (rule.locationId === null || rule.locationId === primary?.id),
  );
  const own = rules.filter((rule) => staffId !== null && rule.staffMemberId === staffId);
  const exceptions = schedules.exceptions.filter(mine).filter(appliesTo(staffId));
  const occupied = schedules.busy.filter(
    (item) => mine(item) && item.staffMemberId === staffId && item.id !== except,
  );
  const day = {
    timezone,
    durationMinutes,
    now,
    rules: own.length > 0 ? own : rules.filter((rule) => rule.staffMemberId === null),
    extra: exceptions.filter((item) => item.kind === 'custom_open').map(range),
    blocked: [
      ...exceptions.filter((item) => item.kind === 'closed').map(range),
      ...occupied.map(range),
    ],
  };
  return (date) => openSlots({ ...day, date });
}

/** Uma única regra de "está livre?" para consulta, criação, remarcação e reatribuição. */
@Injectable()
export class BookingAvailability {
  constructor(@Inject(BookingRepository) private readonly repo: BookingRepository) {}

  async slots(
    capacity: Capacity,
    date: string,
    durationMinutes: number,
    db: DbOrTx,
    now = new Date(),
  ): Promise<Date[]> {
    const found = await this.range(capacity, date, date, durationMinutes, db, now);
    return found.get(date) ?? [];
  }

  /** Horários livres de cada data do intervalo, lendo expediente e reservas uma vez só. */
  async range(
    capacity: Capacity,
    first: string,
    last: string,
    durationMinutes: number,
    db: DbOrTx,
    now = new Date(),
  ): Promise<Map<string, Date[]>> {
    const { from, to } = interval(first, last, capacity.timezone);
    const schedules = await this.repo.schedules([capacity.businessId], from, to, db);
    const slotsOn = dayCalculator(schedules, capacity, durationMinutes, now);
    return new Map(datesBetween(first, last).map((date) => [date, slotsOn(date)]));
  }

  /** Sem olhar o expediente: usado quando quem administra troca o profissional. */
  async isFree(capacity: Capacity, start: Date, end: Date, db: DbOrTx): Promise<boolean> {
    const closed = (await this.repo.exceptions(capacity.businessId, start, end, db)).filter(
      (item) => item.kind === 'closed' && appliesTo(capacity.staffId)(item),
    );
    if (closed.length > 0) return false;
    const { busy } = await this.repo.schedules([capacity.businessId], start, end, db);
    return !busy.some(
      (item) => item.staffMemberId === capacity.staffId && item.id !== capacity.except,
    );
  }
}
