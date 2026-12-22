import { Inject, Injectable } from '@nestjs/common';
import type { DayAvailability, DayAvailabilityQuery } from '@bora-marca/contracts';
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
    const page = await this.discovery.search(citySlug, {
      category: query.category,
      limit: PAGE_LIMIT_MAX,
    });
    const categories = await this.discovery.categoryIds(query.category);
    const found: DayAvailability[] = [];
    for (const business of page.items.filter((item) => item.bookable)) {
      // Quem administra o negócio não marca nele mesmo: não oferecer o que seria recusado.
      if (await this.repo.membership(userId, business.id)) continue;
      for (const service of await this.repo.services(business.id)) {
        if (!categories.has(service.categoryId)) continue;
        const slots = await this.booking.slots(business.slug, {
          serviceId: service.id,
          date: query.date,
        });
        if (slots.length === 0) continue;
        found.push({
          businessId: business.id,
          businessSlug: business.slug,
          businessName: business.name,
          logoUrl: business.logoUrl,
          serviceId: service.id,
          serviceName: service.name,
          durationMinutes: service.durationMinutes ?? 0,
          priceType: service.priceType,
          priceMinMinor: service.priceMinMinor,
          priceMaxMinor: service.priceMaxMinor,
          priceNote: service.priceNote,
          currency: service.currency,
          slots,
        });
      }
    }
    return found;
  }
}
