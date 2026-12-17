'use client';

import { nearestNeighborhoodSchema } from '@bora-marca/contracts';
import { useState } from 'react';

import { Notice } from '../../components/Notice';
import { api } from '../../lib/api/client';

type State =
  | { readonly status: 'idle' | 'locating' }
  | { readonly status: 'found'; readonly name: string }
  | { readonly status: 'none' | 'denied' | 'error' };

/**
 * Escolhe o bairro pela posição do aparelho, só quando a pessoa pede. A posição vai à API apenas para achar o bairro:
 * não fica no estado, na URL nem em armazenamento, e o navegador ainda pergunta antes de liberá-la.
 */
export function UseMyLocation({
  city,
  onFound,
}: {
  readonly city: string;
  readonly onFound: (slug: string) => void;
}) {
  const [state, setState] = useState<State>({ status: 'idle' });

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
              onFound(neighborhood.slug);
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

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={locate}
        disabled={state.status === 'locating'}
        className="inline-flex min-h-12 items-center justify-center rounded-md border-2 border-border-strong bg-raised px-5 font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {state.status === 'locating' ? 'Procurando seu bairro…' : 'Usar minha localização'}
      </button>
      <p className="text-sm text-ink-secondary">
        Opcional. A posição só é usada para escolher o bairro e não é guardada.
      </p>
      <div role="status" className="flex flex-col gap-2">
        {state.status === 'found' ? (
          <Notice tone="success" title={`Bairro escolhido: ${state.name}`}>
            Confira abaixo e toque em Buscar.
          </Notice>
        ) : null}
        {state.status === 'none' ? (
          <Notice tone="warning" title="Não foi possível achar o seu bairro">
            A posição está imprecisa ou fora da cidade. Escolha o bairro na lista.
          </Notice>
        ) : null}
        {state.status === 'denied' ? (
          <Notice tone="warning" title="A localização não foi liberada">
            Tudo bem: escolha o bairro na lista.
          </Notice>
        ) : null}
        {state.status === 'error' ? (
          <Notice tone="warning" title="Não foi possível consultar o bairro agora">
            Escolha o bairro na lista.
          </Notice>
        ) : null}
      </div>
    </div>
  );
}
