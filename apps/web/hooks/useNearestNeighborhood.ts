'use client';

import { type Neighborhood, nearestNeighborhoodSchema } from '@bora-marca/contracts';
import { useState } from 'react';

import { api } from '../lib/api/client';

export type NearestState =
  | { readonly status: 'idle' | 'locating' }
  | { readonly status: 'found'; readonly name: string }
  | { readonly status: 'none' | 'denied' | 'error' };

/**
 * Acha o bairro pela posição do aparelho, só quando a pessoa pede. A posição vai à API apenas para isso:
 * não fica no estado, na URL nem em armazenamento, e o navegador ainda pergunta antes de liberá-la.
 */
export function useNearestNeighborhood(
  city: string,
  onFound: (neighborhood: Neighborhood) => void,
) {
  const [state, setState] = useState<NearestState>({ status: 'idle' });

  function locate() {
    if (!('geolocation' in navigator)) {
      setState({ status: 'denied' });
      return;
    }
    setState({ status: 'locating' });
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        api
          .request(
            `/cities/${encodeURIComponent(city)}/neighborhoods/nearest`,
            nearestNeighborhoodSchema,
            {
              method: 'POST',
              body: {
                latitude: coords.latitude,
                longitude: coords.longitude,
                accuracyM: Math.round(coords.accuracy),
              },
            },
          )
          .then(({ neighborhood }) => {
            if (neighborhood) {
              onFound(neighborhood);
              setState({ status: 'found', name: neighborhood.name });
            } else {
              setState({ status: 'none' });
            }
          })
          .catch(() => {
            setState({ status: 'error' });
          });
      },
      () => {
        setState({ status: 'denied' });
      },
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 0 },
    );
  }

  return { state, locate };
}
