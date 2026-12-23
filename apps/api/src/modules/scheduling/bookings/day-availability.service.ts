import { Inject, Injectable } from '@nestjs/common';
import type {
  CategoryDaysQuery,
  DayAvailability,
  DayAvailabilityQuery,
} from '@bora-marca/contracts';
import { PAGE_LIMIT_MAX } from '@bora-marca/contracts';

import { DiscoveryService } from '../../catalog/discovery/discovery.service.js';
import { BookingRepository } from './booking.repository.js';
import { BookingService } from './booking.service.js';

/** Quem está livre num dia, na ordem da busca. Cada horário sai da mesma regra da reserva (FR-BOOKING-018). */
@Injectable()
export class DayAvailabilityService {
  constructor(
    @Inject(DiscoveryService) private readonly discovery: DiscoveryService,
    @Inject(BookingRepository) private readonly repo: BookingRepository,
    @Inject(BookingService) private readonly booking: BookingService,
  ) {}

  async find(
    userId: string,
    citySlug: string,
    query: DayAvailabilityQuery,
  ): Promise<DayAvailability[]> {
    const found: DayAvailability[] = [];
    for await (const { business, service } of this.offers(userId, citySlug, query.category)) {
      const slots = await this.booking.slots(business.slug, {
        itemId: service.id,
        date: query.date,
      });
      if (slots.length === 0) continue;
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
        slots,
      });
    }
    return found;
  }

  async days(userId: string, citySlug: string, query: CategoryDaysQuery): Promise<string[]> {
    const found = new Set<string>();
    for await (const { business, service } of this.offers(userId, citySlug, query.category)) {
      const days = await this.booking.days(business.slug, {
        itemId: service.id,
        from: query.from,
        to: query.to,
      });
      for (const date of days) found.add(date);
    }
    return [...found].sort();
  }

  /** Itens agendáveis da categoria que este usuário pode marcar, na ordem da busca. */
  private async *offers(userId: string, citySlug: string, category: string) {
    const page = await this.discovery.search(citySlug, { category, limit: PAGE_LIMIT_MAX });
    const categories = await this.discovery.categoryIds(category);
    for (const business of page.items.filter((item) => item.bookable)) {
      // Quem administra o negócio não marca nele mesmo: não oferecer o que seria recusado.
      if (await this.repo.membership(userId, business.id)) continue;
      for (const service of await this.repo.items(business.id)) {
        if (categories.has(service.categoryId)) yield { business, service };
      }
    }
  }
}
