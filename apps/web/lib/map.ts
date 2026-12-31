import type { Coordinates } from '@bora-marca/contracts';

/** Mapa do OpenFreeMap, sem chave (ADR 0028). Para trocar de fornecedor, muda só aqui. */
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
export const MAP_WORKER_URL = '/maplibre/maplibre-gl-worker.mjs';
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
