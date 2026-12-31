import { type Order, type OrderAction, orderSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { Linking, Text, View } from 'react-native';

import { StatusBadge } from '../../components/StatusBadge';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Form, TextareaField } from '../../components/form';
import { BackButton } from '../../components/BackBar';
import { ActionRow, DetailHero, DetailRows, ItemLine, TotalLine } from '../../components/Detail';
import { ListGroup } from '../../components/ListGroup';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { Section as Block } from '../../components/Section';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { PAYMENT_LABEL } from '../../lib/appointments';
import { useRouter } from '../../lib/router';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { formatAmount } from '../../lib/price';
import { formatWhen, ORDER_BUTTONS, ORDER_STATUS } from '../../lib/orders/labels';
import { disputeSchema, reasonSchema } from '../../lib/orders/order-forms';
import { orderTone } from '../../lib/status-tones';
import { text, theme } from '../../lib/theme';
import { ReviewSection } from '../reviews/ReviewSection';
import { toast } from '../../lib/toast';

const SECTIONS = { dispute: 'Contestar', reject: 'Recusar', cancel: 'Cancelar' } as const;
type Section = keyof typeof SECTIONS;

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
      {resource.status === 'ready' ? null : <BackButton />}
      <ResourceView
        shape="detail"
        resource={resource}
        loading="Carregando o pedido…"
        onRetry={reload}
      >
        {(order) => <Body key={order.id} initial={order} />}
      </ResourceView>
    </Screen>
  );
}

function Body({ initial }: { readonly initial: Order }) {
  const router = useRouter();
  const [order, setOrder] = useState(initial);
  const [open, setOpen] = useState<Section | null>(null);
  const [pending, setPending] = useState(false);

  function done(next: Order) {
    setOrder(next);
    setOpen(null);
  }

  async function run(action: OrderAction) {
    if (pending) return;
    setPending(true);
    try {
      done(
        await (action === 'report_paid'
          ? send(order.id, 'payment-report')
          : send(order.id, 'transitions', { action, reason: null })),
      );
      toast.success('Situação atualizada');
    } catch (caught) {
      toast.error(describeApiError(caught));
    } finally {
      setPending(false);
    }
  }

  const provider = order.role === 'provider';
  const other = provider ? order.customerName : order.businessName;
  const sections = (Object.keys(SECTIONS) as Section[]).filter((section) =>
    order.actions.includes(section),
  );

  return (
    <View style={{ gap: theme.space[5] }}>
      <DetailHero
        name={other}
        imageUrl={provider ? null : order.businessImageUrl}
        status={
          <StatusBadge
            tone={orderTone(order.status)}
            label={`${ORDER_STATUS[order.status]}${order.disputed ? ' · conclusão contestada' : ''}`}
          />
        }
        title={formatWhen(order.requestedAt, order.timezone)}
      >
        <Text style={text.label}>{other}</Text>
        {provider && order.customerPhone ? (
          <Text style={text.body}>{order.customerPhone}</Text>
        ) : null}
        <Text style={text.body}>Pedido {order.number}</Text>
      </DetailHero>
      {order.actions.map((action) =>
        ORDER_BUTTONS[action] ? (
          <Button key={action} label={ORDER_BUTTONS[action]} onPress={() => run(action)} />
        ) : null,
      )}
      <Block title="O que foi pedido">
        <Card>
          {order.items.map((item, index) => (
            <ItemLine
              key={String(index)}
              label={`${String(item.quantity)}x ${item.name}`}
              price={formatAmount(item.lineTotalMinor)}
            />
          ))}
          <TotalLine value={formatAmount(order.totalMinor)} />
        </Card>
      </Block>
      <Block title="Detalhes">
        <Card>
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
        </Card>
      </Block>
      {order.status === 'completed' && !provider ? (
        <ReviewSection sourceType="order" sourceId={order.id} />
      ) : null}
      {provider && sections.length === 0 && !order.whatsappUrl ? null : (
        <ListGroup>
          {order.whatsappUrl ? (
            <ActionRow
              label="Conversar no WhatsApp"
              onPress={() => {
                void Linking.openURL(order.whatsappUrl ?? '');
              }}
            />
          ) : null}
          {provider ? null : (
            <ActionRow
              label="Ver o perfil"
              onPress={() => {
                router.push({
                  pathname: '/profiles/[slug]',
                  params: { slug: order.businessSlug },
                });
              }}
            />
          )}
          {sections.map((section) => (
            <ActionRow
              key={section}
              label={SECTIONS[section]}
              danger={section !== 'dispute'}
              open={open === section}
              onPress={() => {
                setOpen(open === section ? null : section);
              }}
            >
              <ReasonForm action={section} orderId={order.id} onDone={done} />
            </ActionRow>
          ))}
        </ListGroup>
      )}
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
      successMessage={copy.done}
      submitLabel={copy.submit}
      danger={action !== 'dispute'}
      pendingLabel="Enviando…"
    >
      <TextareaField name="reason" label={copy.field} description="A outra parte vê este texto." />
    </Form>
  );
}
