'use client';

import {
  leadPreferenceSchema,
  type ServiceRequest,
  serviceRequestSchema,
} from '@bora-marca/contracts';
import { useState } from 'react';

import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { formatAmount, formatDate, URGENCY } from './labels';
import { QuoteForm } from './RequestForms';

const button =
  'inline-flex min-h-11 w-fit items-center rounded-md border-2 border-border-strong bg-raised px-5 font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

export function OpportunitiesScreen({
  businessId,
  initial,
}: {
  readonly businessId: string;
  readonly initial: readonly ServiceRequest[];
}) {
  const [items, setItems] = useState(initial);
  const [open, setOpen] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const base = `/businesses/${businessId}`;

  async function run(work: () => Promise<void>) {
    setError(null);
    setStatus(null);
    try {
      await work();
    } catch (caught) {
      setError(describeApiError(caught));
    }
  }

  const decline = (item: ServiceRequest) =>
    run(async () => {
      await api.request(`${base}/opportunities/${item.id}/decline`, serviceRequestSchema, {
        method: 'POST',
      });
      setItems((current) => current.filter((other) => other.id !== item.id));
      setStatus('Convite dispensado.');
    });

  const mute = (item: ServiceRequest) =>
    run(async () => {
      await api.request(`${base}/lead-preferences`, leadPreferenceSchema, {
        method: 'POST',
        body: { categorySlug: item.categorySlug, enabled: false },
      });
      setStatus(`Você não receberá novos pedidos de ${item.categoryName}.`);
    });

  return (
    <div className="flex max-w-xl flex-col gap-4">
      <PageHeading
        title="Oportunidades"
        bell
        info="Pedidos abertos na sua categoria. O cliente escolhe uma proposta; você não vê as dos outros. O plano Profissional Plus recebe o convite 6 horas antes, sem mudar a ordem das propostas."
      />
      <div role="status" aria-live="polite">
        {status ? <Notice tone="success" title={status} /> : null}
      </div>
      {error ? <Notice tone="error" role="alert" title={error} /> : null}
      {items.length === 0 ? <p>Nenhum pedido aberto no momento.</p> : null}
      <ul className="flex flex-col divide-y divide-border-subtle">
        {items.map((item) => {
          const mine = item.quotes.find((quote) => quote.status === 'sent');
          return (
            <li key={item.id} className="flex flex-col gap-2 py-4">
              <h2 className="font-semibold break-words text-ink">
                {item.categoryName} · {item.district}
              </h2>
              <p className="text-sm text-ink-secondary">
                {item.customerName} · {URGENCY[item.urgency]} · pedido em{' '}
                {formatDate(item.createdAt, item.timezone)}
              </p>
              <p className="break-words whitespace-pre-line">{item.description}</p>
              {mine ? (
                <p className="font-semibold text-ink">
                  Sua proposta: {formatAmount(mine.amountMinor)}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  className={button}
                  aria-expanded={open === item.id}
                  onClick={() => {
                    setOpen(open === item.id ? null : item.id);
                  }}
                >
                  {mine ? 'Revisar proposta' : 'Enviar orçamento'}
                </button>
                <button type="button" className={button} onClick={() => void decline(item)}>
                  Dispensar
                </button>
                <button type="button" className={button} onClick={() => void mute(item)}>
                  Não receber desta categoria
                </button>
              </div>
              {open === item.id ? (
                <QuoteForm
                  key={String(item.quotes.length)}
                  requestId={item.id}
                  path={`${base}/opportunities/${item.id}/quotes`}
                  revision={Boolean(mine)}
                  onDone={(next) => {
                    setItems((current) =>
                      current.map((other) => (other.id === next.id ? next : other)),
                    );
                    setOpen(null);
                    setStatus('Orçamento enviado.');
                  }}
                />
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
