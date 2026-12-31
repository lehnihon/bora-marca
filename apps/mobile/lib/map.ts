import type { Coordinates } from '@bora-marca/contracts';

/** Mapa do OpenFreeMap, sem chave (ADR 0028). A variável troca de fornecedor sem mexer nas telas. */
export const MAP_STYLE_URL =
  (process.env.EXPO_PUBLIC_MAP_STYLE_URL as string | undefined) ||
  'https://tiles.openfreemap.org/styles/liberty';
export const MAP_CREDIT = 'OpenFreeMap © OpenMapTiles · dados do OpenStreetMap';

/** O MapLibre usa `[longitude, latitude]`. */
export const toLngLat = ({ latitude, longitude }: Coordinates): [number, number] => [
  longitude,
  latitude,
];

/** Distância aproximada em quilômetros; serve só para saber se a pessoa está na cidade. */
export function roughDistanceKm(a: Coordinates, b: Coordinates): number {
  const latitude = (a.latitude - b.latitude) * 111;
  const longitude = (a.longitude - b.longitude) * 111 * Math.cos((a.latitude * Math.PI) / 180);
  return Math.hypot(latitude, longitude);
}
