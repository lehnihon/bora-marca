'use client';

import { Dialog } from '@base-ui/react/dialog';
import type { Coordinates, LocationPin } from '@bora-marca/contracts';
import { useEffect, useRef, useState } from 'react';

import { type MapHandle, MapView } from '../../components/MapView';
import { MAP_CREDIT, roughDistanceKm } from '../../lib/map';

/** Onde o mapa abre; `exact` é `false` quando é só o bairro. */
export interface MapStart {
  readonly center: Coordinates;
  readonly exact: boolean;
}

/** Leitura pior que isso só aproxima o mapa: a pessoa ajusta arrastando. */
const GOOD_ACCURACY_M = 500;
const STREET_ZOOM = 17;
const AREA_ZOOM = 15;
/** Mais longe que isso do bairro, a pessoa está fazendo o cadastro fora da cidade. */
const MAX_FROM_AREA_KM = 15;
const CHECK_ENTRANCE = 'Confira se o pin está na entrada do negócio. Arraste o mapa se precisar.';

const button =
  'inline-flex min-h-12 items-center justify-center rounded-md px-5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** Tela cheia: o pin fica no meio e a pessoa arrasta o mapa até o endereço. */
export function MapPicker({
  start,
  findAddress,
  onConfirm,
  onCancel,
}: {
  readonly start: MapStart;
  /** Presente quando há rua digitada que ainda não virou o ponto. */
  readonly findAddress?: (() => Promise<Coordinates | null>) | undefined;
  readonly onConfirm: (pin: LocationPin) => void;
  readonly onCancel: () => void;
}) {
  const map = useRef<MapHandle>(null);
  const pin = useRef<LocationPin>({ ...start.center, source: 'manual_pin', accuracyM: null });
  // Sem ponto conhecido, confirmar sem mexer marcaria o meio do bairro.
  const [chosen, setChosen] = useState(start.exact);
  const [message, setMessage] = useState<string | null>(null);
  // Sem ponto marcado, o mapa já abre procurando a posição do aparelho.
  const [locating, setLocating] = useState(!start.exact);
  const dragged = useRef(false);

  function readPosition() {
    return new Promise<{ point: Coordinates; accuracyM: number } | null>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          resolve({
            point: { latitude: coords.latitude, longitude: coords.longitude },
            accuracyM: Math.round(coords.accuracy),
          });
        },
        () => {
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 15_000 },
      );
    });
  }

  function showPosition(point: Coordinates, accuracyM: number) {
    const good = accuracyM <= GOOD_ACCURACY_M;
    pin.current = good
      ? { ...point, source: 'device_gps', accuracyM }
      : { ...point, source: 'manual_pin', accuracyM: null };
    map.current?.moveTo(point, STREET_ZOOM);
    setChosen(good);
    setMessage(good ? CHECK_ENTRANCE : 'Posição aproximada. Arraste o mapa para ajustar.');
  }

  async function locate() {
    setMessage(null);
    setLocating(true);
    const reading = await readPosition();
    if (reading) showPosition(reading.point, reading.accuracyM);
    else setMessage('Não foi possível obter a posição. Arraste o mapa até o seu endereço.');
    setLocating(false);
  }

  /** Ao abrir: a posição, se for boa e na cidade; senão a rua digitada; senão o bairro. */
  async function locateOnOpen() {
    const reading = await readPosition();
    setLocating(false);
    // Quem já arrastou o mapa não é levado para outro lugar.
    if (dragged.current) return;
    if (
      reading &&
      reading.accuracyM <= GOOD_ACCURACY_M &&
      roughDistanceKm(reading.point, start.center) <= MAX_FROM_AREA_KM
    ) {
      showPosition(reading.point, reading.accuracyM);
    } else if (findAddress) {
      await goToAddress();
    }
  }

  const openedAt = useRef(locateOnOpen);
  useEffect(() => {
    if (!start.exact) void openedAt.current();
  }, [start.exact]);

  async function goToAddress() {
    if (!findAddress) return;
    setMessage(null);
    const point = await findAddress();
    if (!point) {
      setMessage('Arraste o mapa até o seu endereço.');
      return;
    }
    pin.current = { ...point, source: 'manual_pin', accuracyM: null };
    map.current?.moveTo(point, STREET_ZOOM);
    setChosen(false);
    setMessage('Ajuste o pin na entrada antes de confirmar.');
  }

  function confirm() {
    if (!chosen) {
      setMessage('Arraste o mapa até o seu endereço antes de confirmar.');
      return;
    }
    onConfirm(pin.current);
  }

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <Dialog.Portal>
        <Dialog.Popup className="fixed inset-0 z-50 flex flex-col gap-3 bg-canvas p-4 text-ink md:inset-8 md:rounded-lg md:shadow-lg">
          <Dialog.Title className="font-brand text-lg font-semibold">Marque o ponto</Dialog.Title>
          <p role="status" className="text-sm text-ink-secondary">
            {message ?? 'Arraste o mapa até o pin ficar na entrada do seu negócio.'}
          </p>
          <MapView
            handle={map}
            className="min-h-0 flex-1"
            label="Mapa: use as setas para mover"
            center={start.center}
            zoom={start.exact ? STREET_ZOOM : AREA_ZOOM}
            onUserMove={(center) => {
              dragged.current = true;
              pin.current = { ...center, source: 'manual_pin', accuracyM: null };
              setChosen(true);
              setMessage(null);
            }}
          />
          <p className="text-sm text-ink-secondary">{MAP_CREDIT}</p>
          <button
            type="button"
            disabled={locating}
            onClick={() => void locate()}
            className={`${button} border-2 border-border-strong bg-raised text-ink hover:bg-subtle`}
          >
            {locating ? 'Obtendo a posição…' : 'Usar minha posição'}
          </button>
          {findAddress ? (
            <button
              type="button"
              onClick={() => void goToAddress()}
              className={`${button} border-2 border-border-strong bg-raised text-ink hover:bg-subtle`}
            >
              Ir para o endereço digitado
            </button>
          ) : null}
          <button
            type="button"
            onClick={confirm}
            className={`${button} bg-action-primary text-inverse hover:bg-ink`}
          >
            Confirmar ponto
          </button>
          <Dialog.Close className={`${button} text-brand-primary`}>Cancelar</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
