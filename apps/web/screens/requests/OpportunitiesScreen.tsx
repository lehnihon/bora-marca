'use client';

import { type ServiceRequest, serviceRequestSchema } from '@bora-marca/contracts';
import { useState } from 'react';

import { ActionButton } from '../../components/ActionButton';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { routes } from '../../lib/navigation';
import { toast } from '../../lib/toast';
import { formatAmount } from './labels';
import { OpportunitySheet, opportunityMeta, opportunityTitle, sentQuote } from './OpportunitySheet';

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const danger = `inline-flex min-h-11 items-center justify-center rounded-md border-2 border-error bg-raised px-4 font-semibold text-error hover:bg-subtle ${focus}`;
const neutral = `inline-flex min-h-11 items-center justify-center rounded-md border-2 border-border-strong bg-raised px-4 font-semibold text-ink hover:bg-subtle ${focus}`;

export function OpportunitiesScreen({
  businessId,
  initial,
}: {
  readonly businessId: string;
  readonly initial: readonly ServiceRequest[];
}) {
  const [items, setItems] = useState(initial);
  const [open, setOpen] = useState<string | null>(null);
  const [dismissing, setDismissing] = useState<string | null>(null);
  const selected = items.find((item) => item.id === open);

  async function decline(item: ServiceRequest) {
    try {
      await api.request(
        `/businesses/${businessId}/opportunities/${item.id}/decline`,
        serviceRequestSchema,
        { method: 'POST' },
      );
      setItems((current) => current.filter((other) => other.id !== item.id));
      toast.success('Convite dispensado');
    } catch (caught) {
      toast.error(describeApiError(caught));
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeading
        back={`${routes.business}/${businessId}`}
        title="Propostas"
        info="Pedidos abertos na sua categoria. O cliente escolhe uma proposta; você não vê as dos outros. O plano Profissional Plus recebe o convite 6 horas antes, sem mudar a ordem das propostas."
      />
      {items.length === 0 ? <p>Nenhum pedido aberto no momento.</p> : null}
      <ul className="flex flex-col gap-3">
        {items.map((item) => {
          const mine = sentQuote(item);
          return (
            <li
              key={item.id}
              id={item.id}
              className="flex flex-col gap-3 rounded-lg border border-border-subtle bg-raised p-4"
            >
              <div className="flex items-start gap-2">
                <button
                  type="button"
                  aria-haspopup="dialog"
                  className={`press-row flex min-w-0 flex-1 cursor-pointer flex-col gap-1 rounded-md text-left ${focus}`}
                  onClick={() => {
                    setOpen(item.id);
                  }}
                >
                  <span className="font-semibold break-words text-ink">
                    {opportunityTitle(item)}
                  </span>
                  <span className="text-sm text-ink-secondary">{opportunityMeta(item)}</span>
                  <span className="line-clamp-3 break-words">{item.description}</span>
                  <span className="font-semibold text-brand-primary">
                    {mine ? `Sua proposta: ${formatAmount(mine.amountMinor)}` : 'Responder'}
                    <span aria-hidden="true"> ›</span>
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`Dispensar pedido de ${opportunityTitle(item)}`}
                  className={`flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-xl text-error hover:bg-subtle ${focus}`}
                  onClick={() => {
                    setDismissing(item.id);
                  }}
                >
                  <span aria-hidden="true">✕</span>
                </button>
              </div>
              {dismissing === item.id ? (
                <div className="flex flex-wrap items-center gap-2">
                  <p className="w-full font-semibold text-ink">Dispensar este pedido?</p>
                  <ActionButton className={danger} onClick={() => decline(item)}>
                    Dispensar
                  </ActionButton>
                  <button
                    type="button"
                    className={neutral}
                    onClick={() => {
                      setDismissing(null);
                    }}
                  >
                    Manter
                  </button>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      {selected ? (
        <OpportunitySheet
          businessId={businessId}
          item={selected}
          onClose={() => {
            setOpen(null);
          }}
          onSent={(next) => {
            setItems((current) => current.map((other) => (other.id === next.id ? next : other)));
            setOpen(null);
          }}
        />
      ) : null}
    </div>
  );
}
