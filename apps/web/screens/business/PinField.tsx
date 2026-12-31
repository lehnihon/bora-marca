'use client';

import type { Coordinates, LocationPin } from '@bora-marca/contracts';
import { useBitField } from '@lehnihon/bit-form/react';
import { useMemo, useState } from 'react';

import { fieldId } from '../../components/form/form-context';
import { MapView } from '../../components/MapView';
import { MapPicker, type MapStart } from './MapPicker';
import { decodePin, encodePin } from './location-form';

/** Campo do ponto no mapa: a prévia e o botão que abre a tela de marcar. */
export function PinField({
  findStart,
  findAddress,
  onPicked,
}: {
  /** O ponto da rua digitada, quando há uma que ainda não virou o ponto. */
  readonly findAddress: (hasPin: boolean) => (() => Promise<Coordinates | null>) | undefined;
  /** Onde abrir o mapa quando ainda não há ponto. */
  readonly findStart: () => MapStart;
  readonly onPicked: (pin: LocationPin) => void;
}) {
  const field = useBitField('pin');
  const value = typeof field.value === 'string' ? field.value : '';
  const pin = useMemo(() => decodePin(value), [value]);
  const [start, setStart] = useState<MapStart | null>(null);
  const error = field.meta.error;

  return (
    <div className="flex flex-col gap-2">
      <p className="font-semibold text-ink">Ponto no mapa</p>
      {pin ? (
        <MapView
          key={`${String(pin.latitude)},${String(pin.longitude)}`}
          className="h-44"
          label="Mapa com o ponto marcado"
          center={pin}
          zoom={15}
          interactive={false}
        />
      ) : null}
      <button
        id={fieldId('pin')}
        type="button"
        aria-describedby={error ? `${fieldId('pin')}-error` : undefined}
        onClick={() => {
          setStart(pin ? { center: pin, exact: true } : findStart());
        }}
        className="inline-flex min-h-12 items-center justify-center rounded-md border-2 border-border-strong bg-raised px-5 font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {pin ? 'Ajustar ponto' : 'Marcar no mapa'}
      </button>
      {error && !pin ? (
        <p id={`${fieldId('pin')}-error`} className="text-sm font-semibold text-error">
          Erro: {error}
        </p>
      ) : null}
      {start ? (
        <MapPicker
          start={start}
          findAddress={findAddress(Boolean(pin))}
          onCancel={() => {
            setStart(null);
          }}
          onConfirm={(picked) => {
            setStart(null);
            field.setValue(encodePin(picked));
            field.setBlur();
            onPicked(picked);
          }}
        />
      ) : null}
    </div>
  );
}
