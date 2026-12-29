import {
  type Appointment,
  appointmentSchema,
  type Order,
  orderSchema,
} from '@bora-marca/contracts';
import { useFocusEffect } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { z } from 'zod';

import { Heading } from '../../components/Heading';
import { Button } from '../../components/Button';
import { DateRow } from '../../components/DateRow';
import { EmptyState } from '../../components/EmptyState';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { Segmented } from '../../components/Segmented';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { formatWhen, statusText } from '../../lib/appointments';
import { routes } from '../../lib/navigation';
import { appointmentTone, orderTone } from '../../lib/status-tones';
import { formatWhen as formatOrderWhen, ORDER_STATUS } from '../../lib/orders/labels';
import { useRouter } from '../../lib/router';

const PERIODS = [
  { value: 'upcoming', label: 'Próximos' },
  { value: 'past', label: 'Anteriores' },
] as const;

const OPEN = new Set(['pending_provider', 'confirmed', 'on_the_way', 'in_progress']);
const CLOSED_ORDERS = new Set(['completed', 'cancelled', 'rejected', 'expired']);

async function loadAgenda() {
  const [appointments, orders] = await Promise.all([
    api.request('/me/appointments', z.array(appointmentSchema)),
    // Sem os pedidos a agenda de horários segue funcionando.
    api.request('/me/orders', z.array(orderSchema)).catch(() => [] as Order[]),
  ]);
  return { appointments, orders: orders.filter((order) => order.role === 'customer') };
}

/** Aba Agenda: tudo que foi marcado, por data, separado entre o que vem e o que passou. */
export function AppointmentsScreen({ now }: { readonly now?: Date }) {
  const router = useRouter();
  const [period, setPeriod] = useState<'upcoming' | 'past'>('upcoming');
  const { resource, reload } = useResource('agenda', loadAgenda);
  // Voltar de um horário alterado mostra a situação atual.
  useFocusEffect(reload);
  const past = period === 'past';
  const upcoming = (item: Appointment) =>
    OPEN.has(item.status) && new Date(item.endsAt) > (now ?? new Date());

  function appointmentRow(item: Appointment) {
    const who = (item.role === 'provider' ? item.customerName : item.businessName) ?? '';
    const when = formatWhen(item.startsAt, item.timezone);
    return (
      <DateRow
        key={item.id}
        at={item.startsAt}
        timeZone={item.timezone}
        title={when}
        detail={`${item.itemName} · ${who}`}
        status={statusText(item)}
        tone={item.awaitingUpdate ? 'warning' : appointmentTone(item.status)}
        accessibilityLabel={`Ver ${item.itemName}, ${when}, ${statusText(item)}`}
        onPress={() => {
          router.push({
            pathname: '/appointments/[appointmentId]',
            params: { appointmentId: item.id },
          });
        }}
      />
    );
  }

  function orderRow(order: Order) {
    const count = order.items.reduce((sum, item) => sum + item.quantity, 0);
    return (
      <DateRow
        key={order.id}
        at={order.requestedAt}
        timeZone={order.timezone}
        title={formatOrderWhen(order.requestedAt, order.timezone)}
        detail={`Pedido · ${String(count)} ${count === 1 ? 'item' : 'itens'} · ${order.businessName}`}
        status={ORDER_STATUS[order.status]}
        tone={orderTone(order.status)}
        accessibilityLabel={`Ver pedido ${order.number}, ${ORDER_STATUS[order.status]}`}
        onPress={() => {
          router.push({ pathname: '/orders/[orderId]', params: { orderId: order.id } });
        }}
      />
    );
  }

  return (
    <Screen>
      <Heading title="Agenda" bell />
      <Segmented label="Período" options={PERIODS} value={period} onChange={setPeriod} />
      <ResourceView
        shape="rows"
        resource={resource}
        loading="Carregando seus horários…"
        onRetry={reload}
      >
        {({ appointments, orders }) => {
          const rows = [
            ...appointments
              .filter((item) => upcoming(item) !== past)
              .map((item) => ({ at: item.startsAt, node: appointmentRow(item) })),
            ...orders
              .filter((order) => CLOSED_ORDERS.has(order.status) === past)
              .map((order) => ({ at: order.requestedAt, node: orderRow(order) })),
          ].sort((a, b) => (past ? -1 : 1) * a.at.localeCompare(b.at));
          return rows.length === 0 ? (
            <EmptyState
              icon="calendar-outline"
              title={past ? 'Nada anterior por aqui' : 'Nada marcado ainda'}
              {...(past
                ? {}
                : {
                    action: (
                      <Button
                        label="Marcar"
                        compact
                        icon="add"
                        onPress={() => {
                          router.push(routes.book);
                        }}
                      />
                    ),
                  })}
            />
          ) : (
            <View>{rows.map((row) => row.node)}</View>
          );
        }}
      </ResourceView>
    </Screen>
  );
}
