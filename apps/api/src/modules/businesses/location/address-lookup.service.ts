import { Inject, Injectable } from '@nestjs/common';
import type { AddressReverse, AddressSearch, Coordinates } from '@bora-marca/contracts';

import type { Actor } from '../../authz/actor.js';
import { BusinessAccess } from '../management/business-access.js';
import { ADDRESS_LOOKUP, type AddressLookupPort } from './address-lookup.port.js';
import { BusinessLocationRepository } from './business-location.repository.js';
import type { GeoPoint } from './geo.js';
import { nearestNeighborhood } from './nearest-neighborhood.js';
import { NeighborhoodsRepository } from './neighborhoods.repository.js';
import { slugify } from './slugify.js';

/** O limite do fornecedor é de todos: uma conta só não pode consumi-lo. */
const MAX_PER_MINUTE = 10;

/**
 * Ajuda o responsável a preencher o endereço: texto vira ponto e ponto vira texto. Nada é gravado nem
 * auditado; resultado fora da cidade do negócio é descartado.
 */
@Injectable()
export class AddressLookupService {
  private readonly recent = new Map<string, number[]>();

  constructor(
    @Inject(ADDRESS_LOOKUP) private readonly lookup: AddressLookupPort,
    @Inject(BusinessLocationRepository) private readonly repo: BusinessLocationRepository,
    @Inject(NeighborhoodsRepository) private readonly neighborhoods: NeighborhoodsRepository,
    @Inject(BusinessAccess) private readonly access: BusinessAccess,
  ) {}

  async search(actor: Actor, businessId: string, street: string): Promise<AddressSearch> {
    const city = await this.managedCity(actor, businessId);
    if (!this.allow(actor.userId)) return { point: null };
    const found = await this.lookup.search({ street, city: city.name, stateCode: city.stateCode });
    for (const point of found) {
      if (await this.closest(city.id, point)) return { point };
    }
    return { point: null };
  }

  async reverse(actor: Actor, businessId: string, point: Coordinates): Promise<AddressReverse> {
    const city = await this.managedCity(actor, businessId);
    const closest = await this.closest(city.id, point);
    const found = closest && this.allow(actor.userId) ? await this.lookup.reverse(point) : null;
    const named = found?.suburb
      ? await this.neighborhoods.findActive(city.id, slugify(found.suburb))
      : undefined;
    const number = found?.houseNumber ? `, ${found.houseNumber}` : '';
    return {
      addressLine1: found ? `${found.road}${number}`.slice(0, 160) : null,
      postalCode: found?.postalCode ?? null,
      neighborhoodSlug: (named ?? closest)?.slug ?? null,
    };
  }

  /** Acima do limite a resposta vem vazia, sem erro: a consulta é só uma ajuda. */
  private allow(userId: string): boolean {
    const since = Date.now() - 60_000;
    const times = (this.recent.get(userId) ?? []).filter((time) => time > since);
    const allowed = times.length < MAX_PER_MINUTE;
    if (allowed) times.push(Date.now());
    this.recent.set(userId, times);
    return allowed;
  }

  /** A consulta externa fica fora da transação, que só confere quem pede. */
  private managedCity(actor: Actor, businessId: string) {
    return this.repo.transaction(async (tx) => {
      const business = await this.access.assertManages(actor, businessId, tx);
      const city = await this.repo.city(business.cityId, tx);
      if (!city) throw new Error('business without city');
      return { id: business.cityId, name: city.name, stateCode: city.stateCode };
    });
  }

  private async closest(cityId: string, point: GeoPoint) {
    const rows = await this.neighborhoods.listActive(cityId);
    return nearestNeighborhood(
      { ...point, accuracyM: 0 },
      rows.map((row) => ({
        item: row,
        point: { latitude: row.centroidLatitude, longitude: row.centroidLongitude },
      })),
    );
  }
}
