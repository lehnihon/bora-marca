import type { Coordinates, LocationPin } from '@bora-marca/contracts';
import { Camera, type CameraRef, Map } from '@maplibre/maplibre-react-native';
import type * as ExpoLocation from 'expo-location';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { MAP_CREDIT, MAP_STYLE_URL, roughDistanceKm, toLngLat } from '../../lib/map';
import { text, theme } from '../../lib/theme';

export type LocationModule = typeof ExpoLocation;

/** Onde o mapa abre; `exact` é `false` quando é só o bairro ou um endereço aproximado. */
export interface MapStart {
  readonly center: Coordinates;
  readonly exact: boolean;
}

/** Leitura pior que isso só aproxima o mapa: a pessoa ajusta arrastando. */
const GOOD_ACCURACY_M = 500;
const STREET_ZOOM = 17;
const POSITION_TIMEOUT_MS = 15_000;
const AREA_ZOOM = 15;
/** Mais longe que isso do bairro, a pessoa está fazendo o cadastro fora da cidade. */
const MAX_FROM_AREA_KM = 15;
const CHECK_ENTRANCE = 'Confira se o pin está na entrada do negócio. Arraste o mapa se precisar.';

/** Pin desenhado sobre o centro do mapa, com a ponta no ponto escolhido. */
function CenterPin() {
  return (
    <View style={styles.pinLayer} pointerEvents="none">
      <View style={styles.pin}>
        <Icon name="location" size={44} color={theme.color.action} />
      </View>
    </View>
  );
}

/** Mapa parado com o ponto já marcado. */
export function MapPreview({ point }: { readonly point: Coordinates }) {
  return (
    <View
      style={styles.preview}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Mapa com o ponto marcado"
    >
      <Map
        key={`${String(point.latitude)},${String(point.longitude)}`}
        style={styles.fill}
        mapStyle={MAP_STYLE_URL}
        dragPan={false}
        touchZoom={false}
        doubleTapZoom={false}
        touchRotate={false}
        touchPitch={false}
        attribution={false}
        logo={false}
      >
        <Camera initialViewState={{ center: toLngLat(point), zoom: AREA_ZOOM }} />
      </Map>
      <CenterPin />
    </View>
  );
}

/** Tela cheia: o pin fica no meio e a pessoa arrasta o mapa até o endereço. */
export function MapPicker({
  start,
  loadLocation,
  findAddress,
  onConfirm,
  onCancel,
}: {
  readonly start: MapStart;
  /** Presente quando há rua digitada que ainda não virou o ponto. */
  readonly findAddress?: (() => Promise<Coordinates | null>) | undefined;
  readonly loadLocation: () => Promise<LocationModule>;
  readonly onConfirm: (pin: LocationPin) => void;
  readonly onCancel: () => void;
}) {
  const insets = useSafeAreaInsets();
  const camera = useRef<CameraRef>(null);
  // Movimento pedido antes de o mapa carregar se perde: é repetido quando ele termina.
  const target = useRef<Coordinates | null>(null);
  const pin = useRef<LocationPin>({ ...start.center, source: 'manual_pin', accuracyM: null });
  // Sem ponto conhecido, confirmar sem mexer marcaria o meio do bairro.
  const [chosen, setChosen] = useState(start.exact);
  const [message, setMessage] = useState<string | null>(null);
  // Sem ponto marcado, o mapa já abre procurando a posição do aparelho.
  const [locating, setLocating] = useState(!start.exact);
  const dragged = useRef(false);

  function moveTo(point: Coordinates) {
    target.current = point;
    camera.current?.easeTo({ center: toLngLat(point), zoom: STREET_ZOOM });
  }

  async function readPosition() {
    try {
      const Location = await loadLocation();
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) return null;
      // Sem sinal o aparelho pode nunca responder.
      let timer: ReturnType<typeof setTimeout> | undefined;
      const { coords } = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            reject(new Error('timeout'));
          }, POSITION_TIMEOUT_MS);
        }),
      ]).finally(() => {
        clearTimeout(timer);
      });
      return {
        point: { latitude: coords.latitude, longitude: coords.longitude },
        accuracyM: Math.round(coords.accuracy ?? GOOD_ACCURACY_M + 1),
      };
    } catch {
      return null;
    }
  }

  function showPosition(point: Coordinates, accuracyM: number) {
    const good = accuracyM <= GOOD_ACCURACY_M;
    pin.current = good
      ? { ...point, source: 'device_gps', accuracyM }
      : { ...point, source: 'manual_pin', accuracyM: null };
    moveTo(point);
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
    moveTo(point);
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
    <Modal visible animationType="slide" onRequestClose={onCancel}>
      <StatusBar style="dark" />
      <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={styles.panel}>
          <Text style={text.heading} accessibilityRole="header">
            Marque o ponto
          </Text>
          <Text style={text.small} accessibilityLiveRegion="polite">
            {message ?? 'Arraste o mapa até o pin ficar na entrada do seu negócio.'}
          </Text>
        </View>
        <View style={styles.fill}>
          <Map
            testID="location-map"
            style={styles.fill}
            mapStyle={MAP_STYLE_URL}
            touchRotate={false}
            touchPitch={false}
            logo={false}
            onDidFinishLoadingMap={() => {
              if (target.current && !dragged.current) moveTo(target.current);
            }}
            onRegionDidChange={({ nativeEvent }) => {
              if (!nativeEvent.userInteraction) return;
              dragged.current = true;
              const [longitude, latitude] = nativeEvent.center;
              pin.current = { latitude, longitude, source: 'manual_pin', accuracyM: null };
              setChosen(true);
              setMessage(null);
            }}
          >
            <Camera
              ref={camera}
              initialViewState={{
                center: toLngLat(start.center),
                zoom: start.exact ? STREET_ZOOM : AREA_ZOOM,
              }}
            />
          </Map>
          <CenterPin />
        </View>
        <View style={styles.panel}>
          <Text style={text.small}>{MAP_CREDIT}</Text>
          <Button
            label={locating ? 'Obtendo a posição…' : 'Usar minha posição'}
            variant="secondary"
            onPress={() => {
              if (!locating) void locate();
            }}
          />
          {findAddress ? (
            <Button
              label="Ir para o endereço digitado"
              variant="secondary"
              onPress={() => goToAddress()}
            />
          ) : null}
          <Button label="Confirmar ponto" onPress={confirm} />
          <Button label="Cancelar" variant="text" onPress={onCancel} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.color.canvas },
  fill: { flex: 1 },
  panel: { gap: theme.space[2], padding: theme.space[4] },
  preview: { height: 180, borderRadius: theme.radius.md, overflow: 'hidden' },
  pinLayer: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  // O desenho sobe metade da altura: a ponta, e não o meio do ícone, marca o ponto.
  pin: { transform: [{ translateY: -20 }] },
});
