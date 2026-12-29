import { type Neighborhood, nearestNeighborhoodSchema } from '@bora-marca/contracts';
import type * as ExpoLocation from 'expo-location';
import { useState } from 'react';

import { api } from '../lib/api/client';

export type LocationModule = typeof ExpoLocation;

export type NearestState =
  | { readonly status: 'idle' | 'locating' }
  | { readonly status: 'found'; readonly name: string }
  | { readonly status: 'none' | 'denied' | 'error' };

const loadNative = () => import('expo-location');

/**
 * Acha o bairro pela posição do aparelho, só quando a pessoa toca no botão e o sistema libera a permissão
 * (apenas durante o uso do app). A posição vai à API somente para isso: não fica no estado, em armazenamento
 * nem em URL. O módulo nativo é carregado no toque, então um build sem ele cai no erro.
 */
export function useNearestNeighborhood(
  city: string,
  onFound: (neighborhood: Neighborhood) => void,
  loadLocation: () => Promise<LocationModule> = loadNative,
) {
  const [state, setState] = useState<NearestState>({ status: 'idle' });

  async function locate() {
    setState({ status: 'locating' });
    try {
      const Location = await loadLocation();
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setState({ status: 'denied' });
        return;
      }
      const { coords } = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { neighborhood } = await api.request(
        `/cities/${encodeURIComponent(city)}/neighborhoods/nearest`,
        nearestNeighborhoodSchema,
        {
          method: 'POST',
          body: {
            latitude: coords.latitude,
            longitude: coords.longitude,
            accuracyM: Math.round(coords.accuracy ?? 0),
          },
        },
      );
      if (neighborhood) {
        onFound(neighborhood);
        setState({ status: 'found', name: neighborhood.name });
      } else {
        setState({ status: 'none' });
      }
    } catch {
      setState({ status: 'error' });
    }
  }

  return { state, locate };
}
