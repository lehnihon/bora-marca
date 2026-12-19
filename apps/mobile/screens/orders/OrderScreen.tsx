import { type Order, type OrderAction, orderSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { StatusBadge } from '../../components/StatusBadge';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Form, TextareaField } from '../../components/form';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { PAYMENT_LABEL } from '../../lib/appointments';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { formatAmount } from '../../lib/orders/cart';
import { formatWhen, ORDER_BUTTONS, ORDER_STATUS } from '../../lib/orders/labels';
import { disputeSchema, reasonSchema } from '../../lib/orders/order-forms';
import { orderTone } from '../../lib/status-tones';
import { text, theme } from '../../lib/theme';
import { ReviewSection } from '../reviews/ReviewSection';

const SECTIONS = { reject: 'Recusar', cancel: 'Cancelar', dispute: 'Contestar' } as const;
type Section = keyof typeof SECTIONS;

const REASONS = {
  cancel: { field: 'Motivo do cancelamento', submit: 'Cancelar pedido', schema: reasonSchema },
  reject: { field: 'Motivo da recusa', submit: 'Recusar pedido', schema: reasonSchema },
  dispute: { field: 'O que aconteceu', submit: 'Enviar contestação', schema: disputeSchema },
};

const send = (orderId: string, path: string, body?: unknown) =>
  api.request(`/orders/${orderId}/${path}`, orderSchema, {
    method: 'POST',
    ...(body === undefined ? {} : { body }),
  });

export function OrderScreen({ orderId }: { readonly orderId: string }) {
  const { resource, reload } = useResource(`order:${orderId}`, () =>
    api.request(`/orders/${encodeURIComponent(orderId)}`, orderSchema),
  );
  return (
    <Screen>
      <ResourceView resource={resource} loading="Carregando o pedido…" onRetry={reload}>
        {(order) => <Body key={order.id} initial={order} />}
      </ResourceView>
    </Screen>
  );
}

function Body({ initial }: { readonly initial: Order }) {
  const [order, setOrder] = useState(initial);
  const [open, setOpen] = useState<Section | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function done(next: Order) {
    setOrder(next);
    setOpen(null);
    setError(null);
  }

  async function run(action: OrderAction) {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      done(
        await (action === 'report_paid'
          ? send(order.id, 'payment-report')
          : send(order.id, 'transitions', { action, reason: null })),
      );
    } catch (caught) {
      setError(describeApiError(caught));
    } finally {
      setPending(false);
    }
  }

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
    <View style={{ gap: theme.space[5] }}>
      <Heading title={`Pedido ${order.number}`} />
      <View accessibilityLiveRegion="polite">
        <StatusBadge
          tone={orderTone(order.status)}
          label={`${ORDER_STATUS[order.status]}${order.disputed ? ' · conclusão contestada' : ''}`}
        />
      </View>
      {error ? <Notice tone="error" live="assertive" title={error} /> : null}
      <Card>
        {order.items.map((item, index) => (
          <Text key={String(index)} style={text.body}>
            {String(item.quantity)}x {item.name}
            {item.options.length ? ` (${item.options.join(', ')})` : ''}:{' '}
            {formatAmount(item.lineTotalMinor)}
          </Text>
        ))}
        <Text style={text.label}>Total: {formatAmount(order.totalMinor)}</Text>
      </Card>
      <Card>
        {rows.map(([term, value]) =>
          value ? (
            <View key={term} accessible>
              <Text style={text.small}>{term}</Text>
              <Text style={text.body}>{value}</Text>
            </View>
          ) : null,
        )}
      </Card>
      {order.status === 'completed' && order.role === 'customer' ? (
        <ReviewSection sourceType="order" sourceId={order.id} />
      ) : null}
      {order.actions.map((action) =>
        ORDER_BUTTONS[action] ? (
          <Button key={action} label={ORDER_BUTTONS[action]} onPress={() => void run(action)} />
        ) : null,
      )}
      {(Object.keys(SECTIONS) as Section[]).map((section) =>
        order.actions.includes(section) ? (
          <Button
            key={section}
            label={SECTIONS[section]}
            variant={section === 'dispute' ? 'secondary' : 'danger'}
            hint={open === section ? 'Fecha o formulário' : 'Abre o formulário'}
            onPress={() => {
              setOpen(open === section ? null : section);
            }}
          />
        ) : null,
      )}
      {open ? <ReasonForm key={open} action={open} orderId={order.id} onDone={done} /> : null}
    </View>
  );
}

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
