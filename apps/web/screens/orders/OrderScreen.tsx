'use client';

import { type Order, orderSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import { Form, TextareaField } from '../../components/form';
import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { PAYMENT_LABEL } from '../appointments/labels';
import { ReviewSection } from '../reviews/ReviewSection';
import { formatAmount } from './cart';
import { formatWhen, ORDER_BUTTONS, ORDER_STATUS } from './labels';
import { disputeSchema, reasonSchema } from './order-forms';

const SECTIONS = { reject: 'Recusar', cancel: 'Cancelar', dispute: 'Contestar' } as const;
type Section = keyof typeof SECTIONS;

const button =
  'inline-flex min-h-11 w-fit items-center rounded-md border-2 border-border-strong bg-raised px-5 font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60';

const send = (orderId: string, path: string, body?: unknown) =>
  api.request(`/orders/${orderId}/${path}`, orderSchema, {
    method: 'POST',
    ...(body === undefined ? {} : { body }),
  });

export function OrderScreen({ initial }: { readonly initial: Order }) {
  const [order, setOrder] = useState(initial);
  const [open, setOpen] = useState<Section | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function done(next: Order) {
    setOrder(next);
    setOpen(null);
    setError(null);
  }

  async function run(path: string, body?: unknown) {
    setPending(true);
    setError(null);
    try {
      done(await send(order.id, path, body));
    } catch (caught) {
      setError(describeApiError(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeading title={`Pedido ${order.number}`} />
      <p role="status" className="font-semibold text-ink">
        {ORDER_STATUS[order.status]}
        {order.disputed ? ' · conclusão contestada' : ''}
      </p>
      {error ? <Notice tone="error" role="alert" title={error} /> : null}
      <Details order={order} />
      {order.status === 'completed' && order.role === 'customer' ? (
        <ReviewSection sourceType="order" sourceId={order.id} />
      ) : null}
      <div className="flex flex-wrap gap-3">
        {order.actions.map((action) =>
          ORDER_BUTTONS[action] ? (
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
              {ORDER_BUTTONS[action]}
            </button>
          ) : null,
        )}
        {(Object.keys(SECTIONS) as Section[]).map((section) =>
          order.actions.includes(section) ? (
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
      {open ? <ReasonForm key={open} action={open} orderId={order.id} onDone={done} /> : null}
    </div>
  );
}

function Details({ order }: { readonly order: Order }) {
  const provider = order.role === 'provider';
  const rows: [string, string | null][] = [
    [
      provider ? 'Cliente' : 'Negócio',
      provider
        ? [order.customerName, order.customerPhone].filter(Boolean).join(' · ')
        : order.businessName,
    ],
    ['Retirada', formatWhen(order.requestedAt, order.timezone)],
    [
      'Resposta até',
      order.status === 'pending_provider' ? formatWhen(order.expiresAt, order.timezone) : null,
    ],
    ['Pagamento direto', PAYMENT_LABEL[order.paymentMethod]],
    [
      'Situação do pagamento',
      order.paymentStatus === 'reported_paid' ? 'Declarado como pago (sem verificação)' : null,
    ],
    ['Observações', order.notes],
    ['Motivo', order.statusReason],
  ];
  return (
    <>
      <ul className="flex flex-col gap-2">
        {order.items.map((item, index) => (
          <li key={String(index)} className="break-words">
            {String(item.quantity)}x {item.name}
            {item.options.length ? ` (${item.options.join(', ')})` : ''}:{' '}
            {formatAmount(item.lineTotalMinor)}
          </li>
        ))}
      </ul>
      <p className="font-semibold text-ink">Total: {formatAmount(order.totalMinor)}</p>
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
    </>
  );
}

const REASONS = {
  cancel: { field: 'Motivo do cancelamento', submit: 'Cancelar pedido', schema: reasonSchema },
  reject: { field: 'Motivo da recusa', submit: 'Recusar pedido', schema: reasonSchema },
  dispute: { field: 'O que aconteceu', submit: 'Enviar contestação', schema: disputeSchema },
};

function ReasonForm({
  orderId,
  action,
  onDone,
}: {
  readonly orderId: string;
  readonly action: Section;
  readonly onDone: (order: Order) => void;
}) {
  const copy = REASONS[action];
  const [store] = useState(() =>
    createBitStore<{ reason: string }>({
      initialValues: { reason: '' },
      validation: { resolver: zodResolver(copy.schema) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={async ({ reason }) => {
        try {
          onDone(
            action === 'dispute'
              ? await send(orderId, 'dispute', { reason })
              : await send(orderId, 'transitions', { action, reason }),
          );
          return undefined;
        } catch (error) {
          return mapSubmitError(error, { fields: ['reason'] });
        }
      }}
      submitLabel={copy.submit}
      pendingLabel="Enviando…"
    >
      <TextareaField name="reason" label={copy.field} description="A outra parte vê este texto." />
    </Form>
  );
}
