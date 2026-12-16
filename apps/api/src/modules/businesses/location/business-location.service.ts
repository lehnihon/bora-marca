import { Inject, Injectable } from '@nestjs/common';
import type { BusinessLocation, UpdateBusinessLocation } from '@bora-marca/contracts';

import type { DbOrTx } from '../../../database/client.js';
import { AuditLogRepository } from '../../audit/audit-log.repository.js';
import type { Actor } from '../../authz/actor.js';
import { BusinessAccess } from '../management/business-access.js';
import {
  type BusinessLocationChanges,
  BusinessLocationRepository,
  type BusinessLocationRow,
} from './business-location.repository.js';
import {
  gpsFarFromNeighborhood,
  impreciseGps,
  unknownNeighborhood,
} from './business-location.errors.js';
import { haversineDistanceM } from './geo.js';
import { NeighborhoodsRepository, type NeighborhoodRow } from './neighborhoods.repository.js';
import { slugify } from './slugify.js';

/** Leitura pior que isso não distingue um bairro do vizinho. */
const MAX_ACCURACY_M = 500;
const MAX_FROM_CENTROID_M = 15_000;

type Point = Pick<
  BusinessLocationChanges,
  | 'latitude'
  | 'longitude'
  | 'locationPrecision'
  | 'coordinatesSource'
  | 'accuracyM'
  | 'geocodedAt'
  | 'geocodingProvider'
>;

/**
 * Onde o negócio atende (FR-LOCATION-001/002, ADR 0010): posição do aparelho quando a pessoa pede, senão o centroide
 * do bairro. Sem um nem outro não há coordenada, e a distância não é exibida.
 */
@Injectable()
export class BusinessLocationService {
  constructor(
    @Inject(BusinessLocationRepository) private readonly repo: BusinessLocationRepository,
    @Inject(NeighborhoodsRepository) private readonly neighborhoods: NeighborhoodsRepository,
    @Inject(BusinessAccess) private readonly access: BusinessAccess,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
  ) {}

  get(actor: Actor, businessId: string): Promise<BusinessLocation> {
    return this.repo.transaction(async (tx) => {
      const { city } = await this.managed(actor, businessId, tx);
      return this.view(city.slug, await this.repo.primary(businessId, tx));
    });
  }

  save(actor: Actor, businessId: string, input: UpdateBusinessLocation): Promise<BusinessLocation> {
    return this.repo.transaction(async (tx) => {
      const { business, city } = await this.managed(actor, businessId, tx);
      await this.repo.lockBusiness(businessId, tx);
      const before = await this.repo.primary(businessId, tx);

      const neighborhood = input.neighborhoodSlug
        ? await this.neighborhoods.findActive(business.cityId, input.neighborhoodSlug)
        : undefined;
      if (input.neighborhoodSlug && !neighborhood) throw unknownNeighborhood();

      await this.repo.savePrimary(
        businessId,
        before?.id,
        {
          addressLine1: input.addressLine1,
          addressLine2: input.addressLine2,
          postalCode: input.postalCode,
          district: neighborhood?.name ?? null,
          city: city.name,
          locationVisibility: input.visibility,
          ...this.point(input, neighborhood, before),
        },
        tx,
      );

      const after = this.view(city.slug, await this.repo.primary(businessId, tx));
      // A auditoria não guarda endereço nem coordenada.
      const summary = (value: BusinessLocation) => ({
        neighborhoodSlug: value.neighborhoodSlug,
        precision: value.precision,
        source: value.source,
        visibility: value.visibility,
      });
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'user',
          action: 'business_location_updated',
          targetType: 'business',
          targetId: businessId,
          before: before ? summary(this.view(city.slug, before)) : null,
          after: summary(after),
        },
        tx,
      );
      return after;
    });
  }

  private async managed(actor: Actor, businessId: string, tx: DbOrTx) {
    const business = await this.access.assertManages(actor, businessId, tx);
    const city = await this.repo.city(business.cityId, tx);
    if (!city) throw new Error('business without city');
    return { business, city };
  }

  private point(
    input: UpdateBusinessLocation,
    neighborhood: NeighborhoodRow | undefined,
    before: BusinessLocationRow | undefined,
  ): Point {
    if (input.gps) {
      const { latitude, longitude, accuracyM } = input.gps;
      if (accuracyM > MAX_ACCURACY_M) throw impreciseGps();
      if (
        neighborhood &&
        haversineDistanceM(
          { latitude, longitude },
          { latitude: neighborhood.centroidLatitude, longitude: neighborhood.centroidLongitude },
        ) > MAX_FROM_CENTROID_M
      ) {
        throw gpsFarFromNeighborhood();
      }
      return {
        latitude,
        longitude,
        locationPrecision: accuracyM <= 50 ? 'exact' : 'street',
        coordinatesSource: 'device_gps',
        accuracyM,
        geocodedAt: new Date(),
        geocodingProvider: null,
      };
    }
    // Salvar de novo sem mudar o endereço não descarta a posição já capturada.
    if (
      before?.coordinatesSource === 'device_gps' &&
      before.addressLine1 === input.addressLine1 &&
      before.district === (neighborhood?.name ?? null)
    ) {
      return {
        latitude: before.latitude,
        longitude: before.longitude,
        locationPrecision: before.locationPrecision,
        coordinatesSource: before.coordinatesSource,
        accuracyM: before.accuracyM,
        geocodedAt: before.geocodedAt,
        geocodingProvider: before.geocodingProvider,
      };
    }
    return {
      latitude: neighborhood?.centroidLatitude ?? null,
      longitude: neighborhood?.centroidLongitude ?? null,
      locationPrecision: neighborhood?.precision ?? 'city',
      coordinatesSource: neighborhood ? 'neighborhood_centroid' : null,
      accuracyM: null,
      geocodedAt: neighborhood ? new Date() : null,
      geocodingProvider: neighborhood ? 'local' : null,
    };
  }

  private view(citySlug: string, row: BusinessLocationRow | undefined): BusinessLocation {
    return {
      citySlug,
      addressLine1: row?.addressLine1 ?? null,
      addressLine2: row?.addressLine2 ?? null,
      postalCode: row?.postalCode ?? null,
      neighborhoodSlug: row?.district ? slugify(row.district) : null,
      visibility: row?.locationVisibility ?? 'neighborhood_only',
      precision: row?.locationPrecision ?? 'city',
      source: row?.coordinatesSource ?? null,
    };
  }
}
