/** Geometria esférica local (ADR 0010): bounding box para candidatos e Haversine para a distância. */
export interface GeoPoint {
  readonly latitude: number;
  readonly longitude: number;
}

export interface BoundingBox {
  readonly minLatitude: number;
  readonly maxLatitude: number;
  readonly minLongitude: number;
  readonly maxLongitude: number;
}

export const EARTH_RADIUS_M = 6_371_008.8;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
const toDegrees = (radians: number) => (radians * 180) / Math.PI;

export function isValidPoint({ latitude, longitude }: GeoPoint): boolean {
  return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
}

export function haversineDistanceM(from: GeoPoint, to: GeoPoint): number {
  const latitude = toRadians(to.latitude - from.latitude);
  const longitude = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(latitude / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(longitude / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * Retângulo que contém o círculo. É um superconjunto: o candidato ainda passa pelo Haversine. Perto dos polos ou do
 * antimeridiano usa todas as longitudes em vez de partir o intervalo.
 */
export function boundingBox(center: GeoPoint, radiusM: number): BoundingBox {
  const angular = radiusM / EARTH_RADIUS_M;
  const minLatitude = Math.max(-90, center.latitude - toDegrees(angular));
  const maxLatitude = Math.min(90, center.latitude + toDegrees(angular));
  const ratio = Math.sin(angular) / Math.cos(toRadians(center.latitude));
  const delta = angular < Math.PI / 2 && ratio < 1 ? toDegrees(Math.asin(ratio)) : 180;
  const wraps = center.longitude - delta < -180 || center.longitude + delta > 180;
  return {
    minLatitude,
    maxLatitude,
    minLongitude: wraps ? -180 : center.longitude - delta,
    maxLongitude: wraps ? 180 : center.longitude + delta,
  };
}
