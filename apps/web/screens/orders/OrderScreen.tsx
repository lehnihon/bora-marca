'use client';

import { type Order, orderSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import { Form, TextareaField } from '../../components/form';
import {
  ActionLink,
  ActionList,
  ActionToggle,
  DetailCard,
  DetailHero,
  DetailRows,
  primaryAction,
} from '../../components/Detail';
import { api } from '../../lib/api/client';
import { routes } from '../../lib/navigation';
import { describeApiError } from '../../lib/api/errors';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { orderTone } from '../../lib/status-tones';
import { PAYMENT_LABEL } from '../appointments/labels';
import { ReviewSection } from '../reviews/ReviewSection';
import { formatAmount } from '../../lib/price';
import { formatWhen, ORDER_BUTTONS, ORDER_STATUS } from './labels';
import { disputeSchema, reasonSchema } from './order-forms';
import { toast } from '../../lib/toast';

const SECTIONS = { dispute: 'Contestar', reject: 'Recusar', cancel: 'Cancelar' } as const;
type Section = keyof typeof SECTIONS;

const send = (orderId: string, path: string, body?: unknown) =>
  api.request(`/orders/${orderId}/${path}`, orderSchema, {
    method: 'POST',
    ...(body === undefined ? {} : { body }),
  });

export function OrderScreen({ initial }: { readonly initial: Order }) {
  const [order, setOrder] = useState(initial);
  const [open, setOpen] = useState<Section | null>(null);
  const [pending, setPending] = useState(false);
  const provider = order.role === 'provider';
  const other = provider ? order.customerName : order.businessName;

  function done(next: Order) {
    setOrder(next);
    setOpen(null);
  }

  async function run(path: string, body?: unknown) {
    setPending(true);
    try {
      done(await send(order.id, path, body));
      toast.success('Situação atualizada');
    } catch (caught) {
      toast.error(describeApiError(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <DetailHero
        back={routes.appointments}
        name={other}
        imageUrl={provider ? null : order.businessImageUrl}
        status={`${ORDER_STATUS[order.status]}${order.disputed ? ' · conclusão contestada' : ''}`}
        tone={orderTone(order.status)}
        title={formatWhen(order.requestedAt, order.timezone)}
        subtitle={
          <>
            <p className="font-semibold text-ink">{other}</p>
            {provider && order.customerPhone ? <p>{order.customerPhone}</p> : null}
            <p>Pedido {order.number}</p>
          </>
        }
      />
      {order.actions.map((action) =>
        ORDER_BUTTONS[action] ? (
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
            {ORDER_BUTTONS[action]}
          </button>
        ) : null,
      )}
      <DetailCard title="O que foi pedido">
        <ul className="flex flex-col gap-2 text-ink">
          {order.items.map((item, index) => (
            <li key={String(index)} className="flex justify-between gap-3">
              <span className="break-words">
                {String(item.quantity)}x {item.name}
              </span>
              <span className="shrink-0 text-ink-secondary">
                {formatAmount(item.lineTotalMinor)}
              </span>
            </li>
          ))}
        </ul>
        <p className="flex justify-between gap-3 border-t border-border-subtle pt-2 font-semibold text-ink">
          <span>Total</span>
          <span>{formatAmount(order.totalMinor)}</span>
        </p>
      </DetailCard>
      <DetailCard title="Detalhes">
        <DetailRows
          rows={[
            [
              'Resposta até',
              order.status === 'pending_provider'
                ? formatWhen(order.expiresAt, order.timezone)
                : null,
            ],
            [
              'Pagamento direto',
              order.paymentStatus === 'reported_paid'
                ? `${PAYMENT_LABEL[order.paymentMethod]} · declarado como pago (sem verificação)`
                : PAYMENT_LABEL[order.paymentMethod],
            ],
            ['Observações', order.notes],
            ['Motivo', order.statusReason],
          ]}
        />
      </DetailCard>
      {order.status === 'completed' && !provider ? (
        <ReviewSection sourceType="order" sourceId={order.id} />
      ) : null}
      <ActionList>
        {order.whatsappUrl ? (
          <ActionLink external href={order.whatsappUrl} label="Conversar no WhatsApp" />
        ) : null}
        {provider ? null : (
          <ActionLink href={`/profiles/${order.businessSlug}`} label="Ver o perfil" />
        )}
        {(Object.keys(SECTIONS) as Section[]).map((section) =>
          order.actions.includes(section) ? (
            <ActionToggle
              key={section}
              label={SECTIONS[section]}
              danger={section !== 'dispute'}
              open={open === section}
              onToggle={() => {
                setOpen(open === section ? null : section);
              }}
            >
              <ReasonForm action={section} orderId={order.id} onDone={done} />
            </ActionToggle>
          ) : null,
        )}
      </ActionList>
    </div>
  );
}

const REASONS = {
  cancel: {
    field: 'Motivo do cancelamento',
    submit: 'Cancelar pedido',
    done: 'Pedido cancelado',
    schema: reasonSchema,
  },
  reject: {
    field: 'Motivo da recusa',
    submit: 'Recusar pedido',
    done: 'Pedido recusado',
    schema: reasonSchema,
  },
  dispute: {
    field: 'O que aconteceu',
    submit: 'Enviar contestação',
    done: 'Contestação enviada',
    schema: disputeSchema,
  },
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
      successMessage={copy.done}
      submitLabel={copy.submit}
      danger={action !== 'dispute'}
      pendingLabel="Enviando…"
    >
      <TextareaField name="reason" label={copy.field} description="A outra parte vê este texto." />
    </Form>
  );
}
