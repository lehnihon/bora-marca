'use client';

import {
  leadPreferenceSchema,
  type ServiceRequest,
  serviceRequestSchema,
} from '@bora-marca/contracts';
import { useState } from 'react';

import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { routes } from '../../lib/navigation';
import { describeApiError } from '../../lib/api/errors';
import { formatAmount, formatDate, URGENCY } from './labels';
import { QuoteForm } from './RequestForms';
import { toast } from '../../lib/toast';
import { ActionButton } from '../../components/ActionButton';

const button =
  'inline-flex min-h-11 w-full items-center justify-center rounded-md border-2 border-border-strong bg-raised px-3 text-center font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const primary =
  'inline-flex min-h-12 w-full items-center justify-center rounded-md bg-action-primary px-5 font-semibold text-inverse hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

export function OpportunitiesScreen({
  businessId,
  initial,
}: {
  readonly businessId: string;
  readonly initial: readonly ServiceRequest[];
}) {
  const [items, setItems] = useState(initial);
  const [open, setOpen] = useState<string | null>(null);
  const base = `/businesses/${businessId}`;

  async function run(work: () => Promise<void>) {
    try {
      await work();
    } catch (caught) {
      toast.error(describeApiError(caught));
    }
  }

  const decline = (item: ServiceRequest) =>
    run(async () => {
      await api.request(`${base}/opportunities/${item.id}/decline`, serviceRequestSchema, {
        method: 'POST',
      });
      setItems((current) => current.filter((other) => other.id !== item.id));
      toast.success('Convite dispensado');
    });

  const mute = (item: ServiceRequest) =>
    run(async () => {
      await api.request(`${base}/lead-preferences`, leadPreferenceSchema, {
        method: 'POST',
        body: { categorySlug: item.categorySlug, enabled: false },
      });
      toast.success(`Você não receberá novos pedidos de ${item.categoryName}`);
    });

  return (
    <div className="flex flex-col gap-4">
      <PageHeading
        back={`${routes.business}/${businessId}`}
        title="Propostas"
        info="Pedidos abertos na sua categoria. O cliente escolhe uma proposta; você não vê as dos outros. O plano Profissional Plus recebe o convite 6 horas antes, sem mudar a ordem das propostas."
      />
      {items.length === 0 ? <p>Nenhum pedido aberto no momento.</p> : null}
      <ul className="flex flex-col divide-y divide-border-subtle">
        {items.map((item) => {
          const mine = item.quotes.find((quote) => quote.status === 'sent');
          return (
            <li key={item.id} id={item.id} className="flex flex-col gap-3 py-4">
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
              <button
                type="button"
                className={primary}
                aria-expanded={open === item.id}
                onClick={() => {
                  setOpen(open === item.id ? null : item.id);
                }}
              >
                {mine ? 'Revisar proposta' : 'Enviar orçamento'}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <ActionButton className={button} onClick={() => decline(item)}>
                  Dispensar
                </ActionButton>
                <ActionButton
                  className={button}
                  aria-label="Não receber desta categoria"
                  onClick={() => mute(item)}
                >
                  Silenciar categoria
                </ActionButton>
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
                    toast.success('Orçamento enviado');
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
