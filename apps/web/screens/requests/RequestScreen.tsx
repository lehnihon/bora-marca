'use client';

import type { Quote, RequestAction, ServiceRequest } from '@bora-marca/contracts';
import { useState } from 'react';

import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { InviteWaveNotice } from './InviteWaveNotice';
import { describeApiError } from '../../lib/api/errors';
import { PAYMENT_LABEL } from '../appointments/labels';
import { TrackingSection } from '../tracking/TrackingSection';
import { AttachmentsSection } from './AttachmentsSection';
import { postAcceptContact } from './contact';
import { PostAcceptLink } from './PostAcceptLink';
import { ReviewSection } from '../reviews/ReviewSection';
import { formatAmount, formatDate, REQUEST_STATUS, URGENCY } from './labels';
import { AcceptForm, QuoteForm, ReasonForm, send } from './RequestForms';

const BUTTONS: Partial<Record<RequestAction, string>> = {
  arrive: 'Cheguei',
  start: 'Iniciar atendimento',
  complete: 'Concluir atendimento',
  report_paid: 'Declarar pagamento feito',
};
const SECTIONS = { decline: 'Recusar', cancel: 'Cancelar', dispute: 'Contestar' } as const;
type Section = keyof typeof SECTIONS;

const QUOTE_NOTE: Record<Quote['status'], string> = {
  sent: '',
  accepted: ' · aceito',
  superseded: ' · substituído',
  withdrawn: ' · retirado',
  rejected: ' · não aceito',
  expired: ' · vencido',
};

const button =
  'inline-flex min-h-11 w-fit items-center rounded-md border-2 border-border-strong bg-raised px-5 font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60';

export function RequestScreen({ initial }: { readonly initial: ServiceRequest }) {
  const [item, setItem] = useState(initial);
  const [open, setOpen] = useState<Section | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = item.quotes.find((quote) => quote.status === 'sent');

  function done(next: ServiceRequest) {
    setItem(next);
    setOpen(null);
    setError(null);
  }

  async function run(path: string, body?: unknown) {
    setPending(true);
    setError(null);
    try {
      done(await send(item.id, path, body));
    } catch (caught) {
      setError(describeApiError(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeading title={item.categoryName} />
      <p role="status" className="font-semibold text-ink">
        {REQUEST_STATUS[item.status]}
        {item.arrivedAt ? ' · profissional chegou' : item.onTheWayAt ? ' · a caminho' : ''}
        {item.disputed ? ' · conclusão contestada' : ''}
      </p>
      {error ? <Notice tone="error" role="alert" title={error} /> : null}
      <InviteWaveNotice wave={item.inviteWave} />
      <Details item={item} />
      <PostAcceptLink contact={postAcceptContact(item)} requestId={item.id} />
      <AttachmentsSection requestId={item.id} />
      {item.quotes.length > 0 ? <Quotes item={item} /> : null}
      {item.status === 'completed' && item.role === 'customer' ? (
        <ReviewSection sourceType="service_request" sourceId={item.id} />
      ) : null}
      {item.actions.includes('accept')
        ? item.quotes
            .filter((quote) => quote.status === 'sent')
            .map((quote) => (
              <section key={quote.id} className="flex flex-col gap-2">
                <h2 className="font-semibold break-words text-ink">
                  {quote.businessName}: {formatAmount(quote.amountMinor)}
                </h2>
                <AcceptForm requestId={item.id} quoteId={quote.id} onDone={done} />
              </section>
            ))
        : null}
      {item.actions.includes('quote') ? (
        <section aria-labelledby="offer-title" className="flex flex-col gap-3">
          <h2 id="offer-title" className="font-brand text-lg font-semibold text-ink">
            {current ? 'Revisar a proposta' : 'Sua proposta'}
          </h2>
          <QuoteForm
            key={String(item.quotes.length)}
            requestId={item.id}
            onDone={done}
            revision={Boolean(current)}
          />
        </section>
      ) : null}
      <TrackingSection
        key={`${item.status}:${item.onTheWayAt ?? ''}:${item.arrivedAt ?? ''}`}
        source={`/service-requests/${item.id}`}
        canStart={item.actions.includes('on_the_way')}
        show={item.status === 'accepted' && item.onTheWayAt !== null}
        pending={pending}
        onStart={(trackingConsentVersion) =>
          void run('transitions', { action: 'on_the_way', reason: null, trackingConsentVersion })
        }
      />
      <div className="flex flex-wrap gap-3">
        {item.actions.map((action) =>
          action !== 'on_the_way' && BUTTONS[action] ? (
            <button
              key={action}
              type="button"
              disabled={pending}
              className={button}
              onClick={() =>
                void (action === 'report_paid'
                  ? run('payment-report')
                  : run('transitions', { action, reason: null }))
              }
            >
              {BUTTONS[action]}
            </button>
          ) : null,
        )}
        {item.actions.includes('withdraw') && current ? (
          <button
            type="button"
            disabled={pending}
            className={button}
            onClick={() => void run(`quotes/${current.id}/withdraw`)}
          >
            Retirar proposta
          </button>
        ) : null}
        {(Object.keys(SECTIONS) as Section[]).map((section) =>
          item.actions.includes(section) ? (
            <button
              key={section}
              type="button"
              aria-expanded={open === section}
              className={button}
              onClick={() => {
                setOpen(open === section ? null : section);
              }}
            >
              {SECTIONS[section]}
            </button>
          ) : null,
        )}
      </div>
      {open ? <ReasonForm key={open} action={open} requestId={item.id} onDone={done} /> : null}
    </div>
  );
}

function Details({ item }: { readonly item: ServiceRequest }) {
  const provider = item.role === 'provider';
  const rows: [string, string | null][] = [
    [
      provider ? 'Cliente' : 'Negócio',
      provider
        ? [item.customerName, item.customerPhone].filter(Boolean).join(' · ')
        : (item.businessName ?? 'Aguardando sua escolha'),
    ],
    ['Serviço', item.serviceName],
    ['Pedido', item.description],
    ['Urgência', URGENCY[item.urgency]],
    ['Data de preferência', item.preferredDate?.split('-').reverse().join('/') ?? null],
    ['Endereço', [item.address, item.district].filter(Boolean).join(', ') || null],
    ['Destino', item.destination],
    ['Pagamento direto', item.paymentMethod ? PAYMENT_LABEL[item.paymentMethod] : null],
    [
      'Situação do pagamento',
      item.paymentStatus === 'reported_paid' ? 'Declarado como pago (sem verificação)' : null,
    ],
    ['Motivo', item.statusReason],
  ];
  return (
    <dl className="flex flex-col gap-3">
      {rows.map(([term, value]) =>
        value ? (
          <div key={term}>
            <dt className="text-sm text-ink-secondary">{term}</dt>
            <dd className="break-words whitespace-pre-line text-ink">{value}</dd>
          </div>
        ) : null,
      )}
    </dl>
  );
}

function Quotes({ item }: { readonly item: ServiceRequest }) {
  return (
    <section aria-labelledby="quotes-title" className="flex flex-col gap-3">
      <h2 id="quotes-title" className="font-brand text-lg font-semibold text-ink">
        Orçamentos
      </h2>
      <ul className="flex flex-col divide-y divide-border-subtle">
        {item.quotes.map((quote) => (
          <li key={quote.id} className="flex flex-col gap-1 py-3">
            <p className="font-semibold text-ink">
              {item.mode === 'open_category' ? `${quote.businessName} · ` : ''}Versão{' '}
              {String(quote.version)}: {formatAmount(quote.amountMinor)}
              {QUOTE_NOTE[quote.status]}
            </p>
            <p className="break-words whitespace-pre-line">{quote.description}</p>
            {quote.conditions ? <p>Condições: {quote.conditions}</p> : null}
            {quote.travelTerms ? <p>Deslocamento: {quote.travelTerms}</p> : null}
            {quote.status === 'sent' ? (
              <p className="text-sm text-ink-secondary">
                Válido até {formatDate(quote.validUntil, item.timezone)}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
