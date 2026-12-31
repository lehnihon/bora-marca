import { Inject, Injectable } from '@nestjs/common';
import type { BusinessLocation, LocationPin, UpdateBusinessLocation } from '@bora-marca/contracts';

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
  impreciseGps,
  pinFarFromNeighborhood,
  pinRequired,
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
 * Onde o negócio atende (FR-LOCATION-001/002, ADR 0010/0028): o ponto marcado pelo responsável é obrigatório
 * para salvar. Cadastros antigos seguem com o centroide do bairro até serem editados.
 */
/** O ponto marcado por alguém; o centroide do bairro não conta. */
function precisePoint(row: BusinessLocationRow): LocationPin | null {
  const { latitude, longitude, coordinatesSource: source, accuracyM } = row;
  if (latitude === null || longitude === null) return null;
  if (source !== 'device_gps' && source !== 'manual_pin') return null;
  return { latitude, longitude, source, accuracyM };
}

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
    if (input.pin) {
      const { latitude, longitude, source, accuracyM } = input.pin;
      const fromDevice = source === 'device_gps';
      if (fromDevice && (accuracyM === null || accuracyM > MAX_ACCURACY_M)) throw impreciseGps();
      if (
        neighborhood &&
        haversineDistanceM(
          { latitude, longitude },
          { latitude: neighborhood.centroidLatitude, longitude: neighborhood.centroidLongitude },
        ) > MAX_FROM_CENTROID_M
      ) {
        throw pinFarFromNeighborhood();
      }
      return {
        latitude,
        longitude,
        locationPrecision: !fromDevice || (accuracyM ?? 0) <= 50 ? 'exact' : 'street',
        coordinatesSource: source,
        accuracyM: fromDevice ? accuracyM : null,
        geocodedAt: new Date(),
        geocodingProvider: null,
      };
    }
    // Salvar de novo sem mudar o endereço mantém o ponto já marcado.
    if (
      before &&
      precisePoint(before) &&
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
    throw pinRequired();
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
      point: row ? precisePoint(row) : null,
    };
  }
}
