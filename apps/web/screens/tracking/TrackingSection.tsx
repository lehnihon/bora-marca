'use client';

import {
  TRACKING_CONSENT_TEXT,
  TRACKING_CONSENT_VERSION,
  type TrackingSession,
  trackingSessionSchema,
} from '@bora-marca/contracts';
import { useEffect, useState } from 'react';

import { Notice } from '../../components/Notice';
import { Sheet } from '../../components/Sheet';
import { api } from '../../lib/api/client';
import { ApiRequestError, describeApiError } from '../../lib/api/errors';

const INTERVAL_MS = 30_000;
const ENDED: Record<string, string> = {
  arrived: 'Compartilhamento encerrado na chegada.',
  completed: 'Compartilhamento encerrado na conclusão.',
  cancelled: 'Compartilhamento interrompido.',
  expired: 'Compartilhamento expirado.',
};
const time = (iso: string) =>
  new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

const primary =
  'inline-flex min-h-11 w-fit items-center rounded-md bg-action-primary px-5 font-semibold text-inverse hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60';
const secondary = 'min-h-11 w-fit font-semibold text-brand-primary';

export const SHARE_LABEL = 'Estou a caminho e compartilhar posição';
export const NO_SHARE_LABEL = 'Estou a caminho sem compartilhar';

/** O consentimento aparece antes de qualquer posição ser coletada (FR-TRACKING-002). */
export function ConsentSheet({
  open,
  onAccept,
  onOpenChange,
}: {
  readonly open: boolean;
  readonly onAccept: (consentVersion: string) => void;
  readonly onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet title="Compartilhar sua posição" open={open} onOpenChange={onOpenChange}>
      <p className="text-ink">{TRACKING_CONSENT_TEXT}</p>
      <button
        type="button"
        className="min-h-12 rounded-md bg-action-primary px-5 font-semibold text-inverse focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        onClick={() => {
          onOpenChange(false);
          onAccept(TRACKING_CONSENT_VERSION);
        }}
      >
        Compartilhar e ir
      </button>
    </Sheet>
  );
}

export function TrackingSection({
  source,
  canStart,
  show,
  pending,
  onStart,
}: {
  /** Caminho da contratação, como `/appointments/{id}`. */
  readonly source: string;
  readonly canStart: boolean;
  readonly show: boolean;
  readonly pending: boolean;
  readonly onStart: (consentVersion?: string) => void;
}) {
  const [asking, setAsking] = useState(false);
  if (canStart) {
    return (
      <section className="flex flex-col gap-3">
        <button
          type="button"
          className={primary}
          disabled={pending}
          onClick={() => {
            setAsking(true);
          }}
        >
          {SHARE_LABEL}
        </button>
        <button
          type="button"
          className={secondary}
          disabled={pending}
          onClick={() => {
            onStart();
          }}
        >
          {NO_SHARE_LABEL}
        </button>
        <ConsentSheet open={asking} onAccept={onStart} onOpenChange={setAsking} />
      </section>
    );
  }
  return show ? <Session source={source} /> : null;
}

function Session({ source }: { readonly source: string }) {
  const [session, setSession] = useState<TrackingSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [signal, setSignal] = useState<string | null>(null);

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
    const failed = (message: string) => {
      if (active) setSignal(message);
    };
    function send() {
      if (!('geolocation' in navigator)) {
        failed('Este navegador não informa localização: nada está sendo enviado.');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        ({ coords, timestamp }) => {
          const accuracyM = Math.round(coords.accuracy);
          if (!active) return;
          if (accuracyM > 500) {
            failed('Sinal impreciso: esta posição não foi enviada.');
            return;
          }
          api
            .request(`/tracking-sessions/${String(sharing)}/points`, trackingSessionSchema, {
              method: 'POST',
              body: {
                clientEventId: crypto.randomUUID(),
                recordedAt: new Date(timestamp).toISOString(),
                latitude: coords.latitude,
                longitude: coords.longitude,
                accuracyM,
              },
            })
            .then(
              (next) => {
                if (active) {
                  setSession(next);
                  setSignal(null);
                }
              },
              () => {
                failed('Não foi possível enviar sua posição. Tentaremos de novo.');
              },
            );
        },
        () => {
          failed('Sem acesso à localização: nada está sendo enviado.');
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 20_000 },
      );
    }
    send();
    const timer = setInterval(send, INTERVAL_MS);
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

  if (error) return <Notice tone="error" role="alert" title={error} />;
  if (!session) return null;
  if (session.status !== 'active') return <p className="text-ink">{ENDED[session.status]}</p>;
  const { position } = session;
  return (
    <section className="flex flex-col gap-3 rounded-md border border-border-subtle p-4">
      <p role="status" className="font-semibold text-ink">
        {session.canShare ? 'Você está compartilhando sua posição' : 'A caminho'}
      </p>
      <p className="text-ink">
        {session.lastPointAt && position
          ? `Última posição às ${time(session.lastPointAt)}, precisão de ${String(position.accuracyM)} m.`
          : 'Aguardando a primeira posição.'}
      </p>
      {session.stale ? (
        <Notice tone="info" title="Posição desatualizada há mais de 2 minutos" />
      ) : null}
      {signal ? <Notice tone="info" role="status" title={signal} /> : null}
      {position && !session.canShare ? (
        <p className="text-ink">
          Coordenadas: {position.latitude}, {position.longitude}
        </p>
      ) : null}
      {session.canShare ? (
        <>
          <p className="text-ink">Mantenha esta página aberta para continuar compartilhando.</p>
          <button type="button" className={secondary} onClick={() => void stop(session.id)}>
            Parar de compartilhar
          </button>
        </>
      ) : null}
    </section>
  );
}
