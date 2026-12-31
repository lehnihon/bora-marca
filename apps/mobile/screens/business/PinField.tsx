import type { Coordinates, LocationPin } from '@bora-marca/contracts';
import { useBitField } from '@lehnihon/bit-form/react-native';
import { useMemo, useState } from 'react';

import { Button } from '../../components/Button';
import { FieldShell } from '../../components/form/FieldShell';
import { type LocationModule, MapPicker, MapPreview, type MapStart } from './MapPicker';
import { decodePin, encodePin } from './location-form';

/** Campo do ponto no mapa: a prévia e o botão que abre a tela de marcar. */
export function PinField({
  findStart,
  loadLocation,
  findAddress,
  onPicked,
}: {
  /** O ponto da rua digitada, quando há uma que ainda não virou o ponto. */
  readonly findAddress: (hasPin: boolean) => (() => Promise<Coordinates | null>) | undefined;
  /** Onde abrir o mapa quando ainda não há ponto. */
  readonly findStart: () => MapStart;
  readonly loadLocation: () => Promise<LocationModule>;
  readonly onPicked: (pin: LocationPin) => void;
}) {
  const field = useBitField('pin');
  const value = typeof field.value === 'string' ? field.value : '';
  const pin = useMemo(() => decodePin(value), [value]);
  const [start, setStart] = useState<MapStart | null>(null);
  return (
    <FieldShell
      name="pin"
      label="Ponto no mapa"
      error={field.meta.error}
      touched={field.meta.touched}
    >
      {({ hint }) => (
        <>
          {pin ? <MapPreview point={pin} /> : null}
          <Button
            label={pin ? 'Ajustar ponto' : 'Marcar no mapa'}
            variant="secondary"
            icon="location-outline"
            {...(hint ? { hint } : {})}
            onPress={() => {
              setStart(pin ? { center: pin, exact: true } : findStart());
            }}
          />
          {start ? (
            <MapPicker
              start={start}
              loadLocation={loadLocation}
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
        </>
      )}
    </FieldShell>
  );
}
