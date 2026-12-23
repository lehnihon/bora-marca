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
    const { businessId, timezone, staffId } = capacity;
    const from = zonedToUtc(`${first}T00:00`, timezone);
    const to = zonedToUtc(`${addDays(last, 2)}T00:00`, timezone);
    // Os atendimentos saem da unidade principal: regra de outra unidade não abre horário.
    const primary = await this.repo.primaryLocation(businessId, db);
    const rules = (await this.repo.rules(businessId, db)).filter(
      (rule) => rule.locationId === null || rule.locationId === primary?.id,
    );
    const own = rules.filter((rule) => staffId !== null && rule.staffMemberId === staffId);
    const exceptions = (await this.repo.exceptions(businessId, from, to, db)).filter(
      appliesTo(staffId),
    );
    const range = (item: { startsAt: Date; endsAt: Date }): Range => ({
      start: item.startsAt,
      end: item.endsAt,
    });
    const day = {
      timezone,
      durationMinutes,
      now,
      rules: own.length > 0 ? own : rules.filter((rule) => rule.staffMemberId === null),
      extra: exceptions.filter((item) => item.kind === 'custom_open').map(range),
      blocked: [
        ...exceptions.filter((item) => item.kind === 'closed').map(range),
        ...(await this.occupied(capacity, from, to, db)).map(range),
      ],
    };
    const found = new Map<string, Date[]>();
    for (let date = first; date <= last; date = addDays(date, 1)) {
      found.set(date, openSlots({ ...day, date }));
    }
    return found;
  }

  /** Sem olhar o expediente: usado quando quem administra troca o profissional. */
  async isFree(capacity: Capacity, start: Date, end: Date, db: DbOrTx): Promise<boolean> {
    const closed = (await this.repo.exceptions(capacity.businessId, start, end, db)).filter(
      (item) => item.kind === 'closed' && appliesTo(capacity.staffId)(item),
    );
    return closed.length === 0 && (await this.occupied(capacity, start, end, db)).length === 0;
  }

  private async occupied(capacity: Capacity, from: Date, to: Date, db: DbOrTx) {
    const busy = await this.repo.busy(capacity.businessId, from, to, db);
    return busy.filter(
      (item) => item.staffMemberId === capacity.staffId && item.id !== capacity.except,
    );
  }
}
