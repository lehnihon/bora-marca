'use client';

import { deviceTokenSchema, type FailedDelivery } from '@bora-marca/contracts';
import { useState } from 'react';

import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';

const channelLabels = { push: 'Push', email: 'E-mail' } as const;

export function DeliveriesScreen({
  initial,
  timeZone,
}: {
  readonly initial: readonly FailedDelivery[];
  readonly timeZone: string;
}) {
  const [rows, setRows] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const date = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone,
  });

  async function replay(id: string) {
    setError(null);
    setStatus(null);
    try {
      await api.request(`/admin/notification-deliveries/${id}/replay`, deviceTokenSchema, {
        method: 'POST',
      });
      setRows((current) => current.filter((row) => row.id !== id));
      setStatus('Entrega recolocada na fila.');
    } catch (caught) {
      setError(describeApiError(caught));
    }
  }

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeading
        title="Avisos com falha"
        lead="Últimas 100 entregas que esgotaram as tentativas. Reenviar fica na auditoria."
      />
      <div role="status" aria-live="polite">
        {status ? <Notice tone="success" title={status} /> : null}
      </div>
      {error ? <Notice tone="error" role="alert" title={error} /> : null}
      {rows.length === 0 ? <p className="text-ink-secondary">Nenhuma falha em aberto.</p> : null}
      <ul className="flex flex-col divide-y divide-border-subtle">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-col gap-2 py-4">
            <h2 className="font-semibold text-ink">{row.title}</h2>
            <p className="break-words text-ink-secondary">
              {channelLabels[row.channel]}
              {row.destinationMasked ? ` · ${row.destinationMasked}` : ''} ·{' '}
              {String(row.attemptCount)} tentativas · {row.errorCode ?? 'sem código'} ·{' '}
              {date.format(new Date(row.updatedAt))}
            </p>
            <button
              type="button"
              onClick={() => void replay(row.id)}
              className="inline-flex min-h-11 w-fit items-center rounded-md border-2 border-border-strong bg-raised px-4 font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              Reenviar
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
