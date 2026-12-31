'use client';

import type { Coordinates } from '@bora-marca/contracts';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';

import { cn } from '../lib/cn';
import { MAP_STYLE_URL, MAP_WORKER_URL, toLngLat } from '../lib/map';
import { MapPinIcon } from './icons';

export interface MapHandle {
  readonly moveTo: (center: Coordinates, zoom: number) => void;
}

/** Mapa com o pin preso no centro: a pessoa arrasta o mapa, não o pin. */
export function MapView({
  center,
  zoom,
  interactive = true,
  onUserMove,
  handle,
  className,
  label,
}: {
  readonly center: Coordinates;
  readonly zoom: number;
  readonly interactive?: boolean;
  /** Só quando a própria pessoa arrasta ou aproxima. */
  readonly onUserMove?: (center: Coordinates) => void;
  readonly handle?: Ref<MapHandle>;
  readonly className?: string;
  readonly label: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const moved = useRef(onUserMove);
  // Movimento pedido antes de a biblioteca carregar (posição já em cache, por exemplo).
  const pending = useRef<{ center: Coordinates; zoom: number } | null>(null);
  const [failed, setFailed] = useState(false);
  // Onde o mapa nasce; mudanças depois disso passam por `moveTo`.
  const [initial] = useState({ center, zoom });

  useEffect(() => {
    moved.current = onUserMove;
  }, [onUserMove]);

  useEffect(() => {
    let cancelled = false;
    // A biblioteca é grande e usa WebGL: só entra quando há um mapa na tela.
    void import('maplibre-gl')
      .then(({ Map, setWorkerUrl }) => {
        if (cancelled || !container.current) return;
        setWorkerUrl(MAP_WORKER_URL);
        const created = new Map({
          container: container.current,
          style: MAP_STYLE_URL,
          center: toLngLat((pending.current ?? initial).center),
          zoom: (pending.current ?? initial).zoom,
          interactive,
          dragRotate: false,
          pitchWithRotate: false,
          attributionControl: false,
        });
        created.on('moveend', (event) => {
          if (!('originalEvent' in event) || !event.originalEvent) return;
          const { lat, lng } = created.getCenter();
          moved.current?.({ latitude: lat, longitude: lng });
        });
        map.current = created;
      })
      .catch(() => {
        setFailed(true);
      });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
  }, [initial, interactive]);

  useImperativeHandle(handle, () => ({
    moveTo: (next, nextZoom) => {
      if (map.current) map.current.easeTo({ center: toLngLat(next), zoom: nextZoom });
      else pending.current = { center: next, zoom: nextZoom };
    },
  }));

  return (
    <div className={cn('relative flex flex-col overflow-hidden rounded-md bg-subtle', className)}>
      <div ref={container} role="application" aria-label={label} className="min-h-0 flex-1" />
      {failed ? (
        <p role="alert" className="absolute inset-0 flex items-center justify-center p-4">
          Não foi possível mostrar o mapa neste navegador.
        </p>
      ) : (
        // O desenho sobe metade da altura: a ponta, e não o meio do ícone, marca o ponto.
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-full text-action-primary"
        >
          <MapPinIcon />
        </span>
      )}
    </div>
  );
}
