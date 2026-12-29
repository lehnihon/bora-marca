import { Inject, Injectable } from '@nestjs/common';
import type { FavoriteBusiness } from '@bora-marca/contracts';

import { notFound } from '../../../common/errors.js';
import { NeighborhoodsRepository } from '../../businesses/location/neighborhoods.repository.js';
import { EntitlementService } from '../../plans/entitlement.service.js';
import { BusinessLogoService } from '../../businesses/media/business-logo.service.js';
import { GamificationService } from '../../gamification/gamification.service.js';
import type { Actor } from '../../authz/actor.js';
import { DiscoveryRepository } from '../discovery/discovery.repository.js';
import { distanceTo } from '../discovery/viewer-distance.js';
import { FavoritesRepository } from './favorites.repository.js';

/** Favoritos privados do usuário (FR-CATALOG-012): não mudam ranking nem avisam o negócio. */
@Injectable()
export class FavoritesService {
  constructor(
    @Inject(FavoritesRepository) private readonly repo: FavoritesRepository,
    @Inject(DiscoveryRepository) private readonly discovery: DiscoveryRepository,
    @Inject(BusinessLogoService) private readonly logos: BusinessLogoService,
    @Inject(EntitlementService) private readonly entitlements: EntitlementService,
    @Inject(NeighborhoodsRepository) private readonly neighborhoods: NeighborhoodsRepository,
    @Inject(GamificationService) private readonly gamification: GamificationService,
  ) {}

  async list(actor: Actor, from?: string): Promise<FavoriteBusiness[]> {
    const rows = await this.repo.list(actor.userId);
    const ids = rows.map((row) => row.businessId);
    const [logos, bookable, details, verified, professional, medals] = await Promise.all([
      this.logos.urls(ids),
      this.discovery.bookableAmong(ids),
      this.discovery.details(ids),
      this.discovery.verifiedAmong(ids),
      this.entitlements.professionalAmong(ids),
      this.gamification.medals(ids),
    ]);
    const origins = new Map(
      await Promise.all(
        [...new Set(from ? rows.map((row) => row.cityId) : [])].map(async (cityId) => {
          const found = await this.neighborhoods.findActive(cityId, from ?? '');
          const origin = found && {
            point: { latitude: found.centroidLatitude, longitude: found.centroidLongitude },
            precision: found.precision,
          };
          return [cityId, origin ?? null] as const;
        }),
      ),
    );
    const withCatalog = new Set(details.items.map((item) => item.businessId));
    return rows.map(({ phoneE164, catalogVisible, whatsappEnabled, cityId, ...row }) => ({
      ...row,
      verified: verified.has(row.businessId),
      medal: medals.get(row.businessId) ?? null,
      professional: professional.has(row.businessId),
      distanceBucket: distanceTo(origins.get(cityId) ?? null, details, row.businessId),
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
