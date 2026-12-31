import {
  TRACKING_CONSENT_TEXT,
  TRACKING_CONSENT_VERSION,
  type TrackingSession,
  trackingSessionSchema,
} from '@bora-marca/contracts';
import { randomUUID } from 'expo-crypto';
import type * as ExpoLocation from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import { Linking, Platform, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Notice } from '../../components/Notice';
import { Sheet } from '../../components/Sheet';
import { api } from '../../lib/api/client';
import { ApiRequestError, describeApiError } from '../../lib/api/errors';
import { text, theme } from '../../lib/theme';

type LocationModule = Pick<
  typeof ExpoLocation,
  'requestForegroundPermissionsAsync' | 'getCurrentPositionAsync' | 'Accuracy'
>;
const loadExpoLocation = (): Promise<LocationModule> => import('expo-location');

const INTERVAL_MS = 30_000;
const ENDED: Record<string, string> = {
  arrived: 'Compartilhamento encerrado na chegada.',
  completed: 'Compartilhamento encerrado na conclusão.',
  cancelled: 'Compartilhamento interrompido.',
  expired: 'Compartilhamento expirado.',
};
const time = (iso: string) =>
  new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export const SHARE_LABEL = 'Estou a caminho e compartilhar posição';
export const NO_SHARE_LABEL = 'Estou a caminho sem compartilhar';

/** O consentimento aparece antes de qualquer posição ser coletada (FR-TRACKING-002). */
export function ConsentSheet({
  onAccept,
  onClose,
}: {
  readonly onAccept: (consentVersion: string) => void;
  readonly onClose: () => void;
}) {
  return (
    <Sheet title="Compartilhar sua posição" onClose={onClose}>
      <Text style={text.body}>{TRACKING_CONSENT_TEXT}</Text>
      <Button
        label="Compartilhar e ir"
        onPress={() => {
          onClose();
          onAccept(TRACKING_CONSENT_VERSION);
        }}
      />
    </Sheet>
  );
}

export function TrackingSection({
  source,
  canStart,
  show,
  onStart,
  loadLocation = loadExpoLocation,
}: {
  /** Caminho da contratação, como `/appointments/{id}`. */
  readonly source: string;
  readonly canStart: boolean;
  readonly show: boolean;
  readonly onStart: (consentVersion?: string) => void;
  readonly loadLocation?: () => Promise<LocationModule>;
}) {
  const [asking, setAsking] = useState(false);
  if (canStart) {
    return (
      <View style={{ gap: theme.space[3] }}>
        <Button
          label={SHARE_LABEL}
          onPress={() => {
            setAsking(true);
          }}
        />
        <Button
          label={NO_SHARE_LABEL}
          variant="secondary"
          onPress={() => {
            onStart();
          }}
        />
        {asking ? (
          <ConsentSheet
            onAccept={onStart}
            onClose={() => {
              setAsking(false);
            }}
          />
        ) : null}
      </View>
    );
  }
  return show ? <Session source={source} loadLocation={loadLocation} /> : null;
}

function Session({
  source,
  loadLocation,
}: {
  readonly source: string;
  readonly loadLocation: () => Promise<LocationModule>;
}) {
  const [session, setSession] = useState<TrackingSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [signal, setSignal] = useState<string | null>(null);
  const load = useRef(loadLocation);

  useEffect(() => {
    let active = true;
    const read = () =>
      api.request(`${source}/tracking`, trackingSessionSchema).then(
        (next) => {
          if (active) {
            setSession(next);
            setError(null);
          }
        },
        (caught: unknown) => {
          // Sem sessão: o profissional foi sem compartilhar.
          if (active && !(caught instanceof ApiRequestError && caught.code === 'not_found')) {
            setError(describeApiError(caught));
          }
        },
      );
    void read();
    const timer = setInterval(() => void read(), INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [source]);

  const sharing = session?.canShare ? session.id : null;
  useEffect(() => {
    if (!sharing) return;
    let active = true;
    // Em função para o valor ser relido depois de cada espera.
    const alive = () => active;
    async function send() {
      try {
        const Location = await load.current();
        const permission = await Location.requestForegroundPermissionsAsync();
        if (!permission.granted) {
          if (alive()) setSignal('Sem permissão de localização: nada está sendo enviado.');
          return;
        }
        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        const accuracyM = Math.round(position.coords.accuracy ?? 0);
        if (!alive()) return;
        if (accuracyM > 500) {
          setSignal('Sinal impreciso: esta posição não foi enviada.');
          return;
        }
        const next = await api.request(
          `/tracking-sessions/${String(sharing)}/points`,
          trackingSessionSchema,
          {
            method: 'POST',
            body: {
              clientEventId: randomUUID(),
              recordedAt: new Date(position.timestamp).toISOString(),
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracyM,
            },
          },
        );
        if (alive()) {
          setSession(next);
          setSignal(null);
        }
      } catch {
        if (alive()) setSignal('Não foi possível enviar sua posição. Tentaremos de novo.');
      }
    }
    void send();
    const timer = setInterval(() => void send(), INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [sharing]);

  async function stop(id: string) {
    try {
      setSession(
        await api.request(`/tracking-sessions/${id}/revoke`, trackingSessionSchema, {
          method: 'POST',
        }),
      );
    } catch (caught) {
      setError(describeApiError(caught));
    }
  }

  if (error) return <Notice tone="error" live="polite" title={error} />;
  if (!session) return null;
  if (session.status !== 'active') {
    return <Text style={text.body}>{ENDED[session.status]}</Text>;
  }
  const { position } = session;
  return (
    <View style={{ gap: theme.space[3] }}>
      <Text style={text.label} accessibilityLiveRegion="polite">
        {session.canShare ? 'Você está compartilhando sua posição' : 'A caminho'}
      </Text>
      <Text style={text.body}>
        {session.lastPointAt && position
          ? `Última posição às ${time(session.lastPointAt)}, precisão de ${String(position.accuracyM)} m.`
          : 'Aguardando a primeira posição.'}
      </Text>
      {session.stale ? (
        <Notice tone="info" title="Posição desatualizada há mais de 2 minutos" />
      ) : null}
      {signal ? <Notice tone="info" live="polite" title={signal} /> : null}
      {position && !session.canShare && Platform.OS === 'android' ? (
        <Button
          label="Abrir no mapa do aparelho"
          variant="secondary"
          onPress={() =>
            void Linking.openURL(`geo:${String(position.latitude)},${String(position.longitude)}`)
          }
        />
      ) : null}
      {position && !session.canShare ? (
        <Text style={text.small} selectable>
          Coordenadas: {position.latitude}, {position.longitude}
        </Text>
      ) : null}
      {session.canShare ? (
        <>
          <Text style={text.small}>Mantenha esta tela aberta para continuar compartilhando.</Text>
          <Button
            label="Parar de compartilhar"
            variant="secondary"
            onPress={() => void stop(session.id)}
          />
        </>
      ) : null}
    </View>
  );
}
