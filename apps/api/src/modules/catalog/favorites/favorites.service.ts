import { Inject, Injectable } from '@nestjs/common';
import type { FavoriteBusiness } from '@bora-marca/contracts';

import { notFound } from '../../../common/errors.js';
import { BusinessLogoService } from '../../businesses/media/business-logo.service.js';
import type { Actor } from '../../authz/actor.js';
import { DiscoveryRepository } from '../discovery/discovery.repository.js';
import { FavoritesRepository } from './favorites.repository.js';

/** Favoritos privados do usuário (FR-CATALOG-012): não mudam ranking nem avisam o negócio. */
@Injectable()
export class FavoritesService {
  constructor(
    @Inject(FavoritesRepository) private readonly repo: FavoritesRepository,
    @Inject(DiscoveryRepository) private readonly discovery: DiscoveryRepository,
    @Inject(BusinessLogoService) private readonly logos: BusinessLogoService,
  ) {}

  async list(actor: Actor): Promise<FavoriteBusiness[]> {
    const rows = await this.repo.list(actor.userId);
    const ids = rows.map((row) => row.businessId);
    const [logos, bookable, details] = await Promise.all([
      this.logos.urls(ids),
      this.discovery.bookableAmong(ids),
      this.discovery.details(ids),
    ]);
    const withCatalog = new Set(
      [...details.services, ...details.products].map((item) => item.businessId),
    );
    return rows.map(({ phoneE164, catalogVisible, whatsappEnabled, ...row }) => ({
      ...row,
      logoUrl: logos.get(row.businessId) ?? null,
      bookable: bookable.has(row.businessId),
      hasCatalog: catalogVisible && withCatalog.has(row.businessId),
      hasWhatsapp: whatsappEnabled && phoneE164 !== null,
    }));
  }

  async add(actor: Actor, businessId: string): Promise<FavoriteBusiness[]> {
    if (!(await this.repo.isVisible(businessId))) throw notFound();
    await this.repo.add(actor.userId, businessId);
    return this.list(actor);
  }

  async remove(actor: Actor, businessId: string): Promise<FavoriteBusiness[]> {
    await this.repo.remove(actor.userId, businessId);
    return this.list(actor);
  }
}
