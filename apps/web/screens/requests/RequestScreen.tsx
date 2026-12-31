'use client';

import type { Quote, RequestAction, ServiceRequest } from '@bora-marca/contracts';
import { useState } from 'react';

import {
  ActionList,
  ActionToggle,
  DetailCard,
  DetailRows,
  primaryAction,
} from '../../components/Detail';
import { PageHeading } from '../../components/PageHeading';
import { StatusPill } from '../../components/StatusPill';
import { requestTone } from '../../lib/status-tones';
import { describeApiError } from '../../lib/api/errors';
import { PAYMENT_LABEL } from '../appointments/labels';
import { TrackingSection } from '../tracking/TrackingSection';
import { AttachmentsSection } from './AttachmentsSection';
import { postAcceptContact } from './contact';
import { PostAcceptLink } from './PostAcceptLink';
import { ReviewSection } from '../reviews/ReviewSection';
import { formatAmount, formatDate, REQUEST_STATUS, URGENCY } from './labels';
import { AcceptForm, QuoteForm, ReasonForm, send } from './RequestForms';
import { toast } from '../../lib/toast';
import { ActionButton } from '../../components/ActionButton';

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

const danger: readonly Section[] = ['decline', 'cancel'];

export function RequestScreen({ initial }: { readonly initial: ServiceRequest }) {
  const [item, setItem] = useState(initial);
  const [open, setOpen] = useState<Section | null>(null);
  const [pending, setPending] = useState(false);
  const current = item.quotes.find((quote) => quote.status === 'sent');

  function done(next: ServiceRequest) {
    setItem(next);
    setOpen(null);
  }

  async function run(path: string, body?: unknown) {
    setPending(true);
    try {
      done(await send(item.id, path, body));
      toast.success('Situação atualizada');
    } catch (caught) {
      toast.error(describeApiError(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeading back="/requests" title={item.categoryName} />
      <StatusPill
        tone={requestTone(item.status)}
        label={`${REQUEST_STATUS[item.status]}${
          item.arrivedAt ? ' · profissional chegou' : item.onTheWayAt ? ' · a caminho' : ''
        }${item.disputed ? ' · conclusão contestada' : ''}`}
        live
      />
      <Details item={item} />
      <PostAcceptLink contact={postAcceptContact(item)} requestId={item.id} />
      <AttachmentsSection requestId={item.id} />
      {item.quotes.length > 0 ? <Quotes item={item} onDone={done} /> : null}
      {item.status === 'completed' && item.role === 'customer' ? (
        <ReviewSection sourceType="service_request" sourceId={item.id} />
      ) : null}
      {item.actions.includes('quote') ? (
        <DetailCard title={current ? 'Revisar a proposta' : 'Sua proposta'}>
          <QuoteForm
            key={String(item.quotes.length)}
            requestId={item.id}
            onDone={done}
            revision={Boolean(current)}
          />
        </DetailCard>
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
      {item.actions.map((action) =>
        action !== 'on_the_way' && BUTTONS[action] ? (
          <button
            key={action}
            type="button"
            disabled={pending}
            className={primaryAction}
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
      <ActionList>
        {item.actions.includes('withdraw') && current ? (
          <li>
            <ActionButton
              disabled={pending}
              className="flex min-h-14 w-full cursor-pointer items-center px-4 text-left font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus disabled:opacity-60"
              onClick={() => run(`quotes/${current.id}/withdraw`)}
            >
              Retirar proposta
            </ActionButton>
          </li>
        ) : null}
        {(Object.keys(SECTIONS) as Section[]).map((section) =>
          item.actions.includes(section) ? (
            <ActionToggle
              key={section}
              label={SECTIONS[section]}
              open={open === section}
              danger={danger.includes(section)}
              onToggle={() => {
                setOpen(open === section ? null : section);
              }}
            >
              <ReasonForm action={section} requestId={item.id} onDone={done} />
            </ActionToggle>
          ) : null,
        )}
      </ActionList>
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
    ['Serviço', item.itemName],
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
    <DetailCard title={provider ? 'Pedido' : 'Seu pedido'}>
      <DetailRows rows={rows} />
    </DetailCard>
  );
}

function Quotes({
  item,
  onDone,
}: {
  readonly item: ServiceRequest;
  readonly onDone: (request: ServiceRequest) => void;
}) {
  return (
    <section aria-labelledby="quotes-title" className="flex flex-col gap-3">
      <h2 id="quotes-title" className="font-brand text-lg font-semibold text-ink">
        Propostas
      </h2>
      <ul className="flex flex-col gap-3">
        {item.quotes.map((quote) => (
          <li
            key={quote.id}
            className="flex flex-col gap-2 rounded-lg border border-border-subtle bg-raised p-4"
          >
            {item.mode === 'open_category' ? (
              <p className="font-semibold break-words text-ink">{quote.businessName}</p>
            ) : null}
            <p className="font-brand text-2xl font-bold text-ink">
              {formatAmount(quote.amountMinor)}
            </p>
            <p className="text-sm text-ink-secondary">
              Versão {String(quote.version)}
              {QUOTE_NOTE[quote.status]}
              {quote.status === 'sent'
                ? ` · válida até ${formatDate(quote.validUntil, item.timezone)}`
                : ''}
            </p>
            <p className="break-words whitespace-pre-line">{quote.description}</p>
            {quote.conditions ? <p>Condições: {quote.conditions}</p> : null}
            {quote.travelTerms ? <p>Deslocamento: {quote.travelTerms}</p> : null}
            {quote.status === 'sent' && item.actions.includes('accept') ? (
              <AcceptForm requestId={item.id} quoteId={quote.id} onDone={onDone} />
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
