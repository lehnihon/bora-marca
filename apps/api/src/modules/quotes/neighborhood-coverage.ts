import { evaluateCoverage, type ServiceArea } from '../businesses/location/coverage.js';

import type { InvitationRepository } from './invitation.repository.js';

type Areas = Awaited<ReturnType<InvitationRepository['areas']>>;
type Neighborhood = NonNullable<Awaited<ReturnType<InvitationRepository['neighborhood']>>>;

/**
 * Negócios que atendem um bairro (pelo centroide). Mesma regra no pedido aberto e nas promoções: quem não declarou
 * área atende no próprio local e não é filtrado.
 */
export function coveredBy<T extends { readonly id: string }>(
  found: readonly T[],
  areas: Areas,
  cityId: string,
  neighborhood: Neighborhood,
): T[] {
  const location = {
    point: {
      latitude: neighborhood.centroidLatitude,
      longitude: neighborhood.centroidLongitude,
    },
    precision: neighborhood.precision,
  };
  return found.filter((business) => {
    const own = areas.flatMap((area): ServiceArea[] => {
      if (area.businessId !== business.id) return [];
      if (area.areaKind === 'municipality') {
        return area.cityId ? [{ kind: 'municipality', cityId: area.cityId }] : [];
      }
      const { centerLatitude: latitude, centerLongitude: longitude, radiusM } = area;
      if (latitude === null || longitude === null || radiusM === null) return [];
      return [{ kind: 'radius', center: { latitude, longitude }, radiusM }];
    });
    return own.length === 0 || evaluateCoverage(own, { cityId, location }) !== 'not_covered';
  });
}
