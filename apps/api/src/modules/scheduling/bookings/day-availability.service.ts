import { Inject, Injectable } from '@nestjs/common';
import type {
  BusinessSummary,
  CategoryDaysQuery,
  DayAvailability,
  DayAvailabilityQuery,
} from '@bora-marca/contracts';
import { BOOKING_HORIZON_DAYS, PAGE_LIMIT_MAX } from '@bora-marca/contracts';

import { DiscoveryService } from '../../catalog/discovery/discovery.service.js';
import { toLocalDateTime } from '../zoned-time.js';
import {
  addDays,
  datesBetween,
  dayCalculator,
  interval,
  type Schedules,
} from './booking-availability.js';
import { BookingRepository, type ServiceRow } from './booking.repository.js';

/**
 * Quem está livre num dia ou num intervalo, na ordem da busca. Cada horário sai da mesma regra da reserva
 * (FR-BOOKING-018); os dados de todos os negócios são lidos em lote, sem uma ida ao banco por negócio.
 */
@Injectable()
export class DayAvailabilityService {
  constructor(
    @Inject(DiscoveryService) private readonly discovery: DiscoveryService,
    @Inject(BookingRepository) private readonly repo: BookingRepository,
  ) {}

  async find(
    userId: string,
    citySlug: string,
    query: DayAvailabilityQuery,
  ): Promise<DayAvailability[]> {
    const offers = await this.offers(userId, citySlug, query.category, query.date, query.date);
    const found: DayAvailability[] = [];
    for (const offer of offers.list) {
      const { business, service, timezone } = offer;
      if (!offer.dates.includes(query.date)) continue;
      const starts = new Set<number>();
      for (const slotsOn of this.calculators(offers.schedules, offer)) {
        for (const slot of slotsOn(query.date)) starts.add(slot.getTime());
      }
      if (starts.size === 0) continue;
      found.push({
        businessId: business.id,
        businessSlug: business.slug,
        businessName: business.name,
        logoUrl: business.logoUrl,
        itemId: service.id,
        itemName: service.name,
        durationMinutes: service.durationMinutes ?? 0,
        priceType: service.priceType,
        priceMinMinor: service.priceMinMinor,
        priceMaxMinor: service.priceMaxMinor,
        priceNote: service.priceNote,
        currency: service.currency,
        slots: [...starts]
          .sort((a, b) => a - b)
          .map((value) => ({
            startsAt: new Date(value).toISOString(),
            localStart: toLocalDateTime(new Date(value), timezone),
          })),
      });
    }
    return found;
  }

  async days(userId: string, citySlug: string, query: CategoryDaysQuery): Promise<string[]> {
    const offers = await this.offers(userId, citySlug, query.category, query.from, query.to);
    const found = new Set<string>();
    for (const offer of offers.list) {
      for (const slotsOn of this.calculators(offers.schedules, offer)) {
        // Dia que já tem alguém livre não precisa ser calculado de novo.
        for (const date of offer.dates) {
          if (!found.has(date) && slotsOn(date).length > 0) found.add(date);
        }
      }
    }
    return [...found].sort();
  }

  /** Um cálculo por profissional do item; sem profissional, a capacidade geral do negócio. */
  private calculators(schedules: Schedules, offer: Offer) {
    const { business, service, timezone, staffIds } = offer;
    const length = service.durationMinutes ? service.durationMinutes + service.bufferMinutes : 0;
    return staffIds.map((staffId) =>
      dayCalculator(schedules, { businessId: business.id, timezone, staffId }, length),
    );
  }

  /** Itens agendáveis da categoria que este usuário pode marcar, na ordem da busca, e suas agendas. */
  private async offers(
    userId: string,
    citySlug: string,
    category: string,
    first: string,
    last: string,
  ) {
    const page = await this.discovery.search(citySlug, { category, limit: PAGE_LIMIT_MAX });
    const categories = await this.discovery.categoryIds(category);
    const businesses = page.items.filter((item) => item.bookable);
    const offered = await this.repo.offered(
      userId,
      businesses.map((business) => business.id),
    );

    const list: Offer[] = [];
    for (const business of businesses) {
      const timezone = offered.timezones.get(business.id);
      // Quem administra o negócio não marca nele mesmo: não oferecer o que seria recusado.
      if (!timezone || offered.mine.has(business.id)) continue;
      const today = toLocalDateTime(new Date(), timezone).slice(0, 10);
      const horizon = addDays(today, BOOKING_HORIZON_DAYS);
      const dates = datesBetween(first > today ? first : today, last < horizon ? last : horizon);
      for (const service of offered.services) {
        if (service.businessId !== business.id || !categories.has(service.categoryId)) continue;
        const linked = service.durationMinutes
          ? offered.staff.filter((member) => member.itemId === service.id)
          : [];
        const staffIds = linked.filter((member) => member.active).map((member) => member.id);
        if (linked.length > 0 && staffIds.length === 0) continue;
        list.push({
          business,
          service,
          timezone,
          dates,
          staffIds: staffIds.length > 0 ? staffIds : [null],
        });
      }
    }

    const [head] = list;
    // Todos os negócios são da mesma cidade, logo do mesmo fuso.
    const { from, to } = interval(first, last, head?.timezone ?? 'UTC');
    const schedules = await this.repo.schedules(
      [...new Set(list.map((offer) => offer.business.id))],
      from,
      to,
    );
    return { list, schedules };
  }
}

interface Offer {
  readonly business: BusinessSummary;
  readonly service: ServiceRow;
  readonly timezone: string;
  readonly dates: readonly string[];
  readonly staffIds: readonly (string | null)[];
}
