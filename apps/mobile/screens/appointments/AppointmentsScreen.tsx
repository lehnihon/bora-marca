import {
  type Appointment,
  appointmentSchema,
  type Order,
  orderSchema,
} from '@bora-marca/contracts';
import { useFocusEffect } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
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
import { formatWhen as formatOrderWhen, ORDER_STATUS } from '../../lib/orders/labels';
import { text, theme } from '../../lib/theme';
import { useRouter } from '../../lib/router';

const PERIODS = [
  { value: 'upcoming', label: 'Próximos' },
  { value: 'past', label: 'Anteriores' },
] as const;

const OPEN = new Set(['pending_provider', 'confirmed', 'on_the_way', 'in_progress']);
const CLOSED_ORDERS = new Set(['picked_up', 'delivered', 'cancelled', 'rejected', 'expired']);

async function loadAgenda() {
  const [appointments, orders] = await Promise.all([
    api.request('/me/appointments', z.array(appointmentSchema)),
    // Sem as encomendas a agenda de horários segue funcionando.
    api.request('/me/orders', z.array(orderSchema)).catch(() => [] as Order[]),
  ]);
  return { appointments, orders: orders.filter((order) => order.role === 'customer') };
}

/** Aba Agenda: horários e encomendas, separados entre o que vem e o que passou. */
export function AppointmentsScreen({ now }: { readonly now?: Date }) {
  const router = useRouter();
  const [period, setPeriod] = useState<'upcoming' | 'past'>('upcoming');
  const { resource, reload } = useResource('agenda', loadAgenda);
  // Voltar de um horário alterado mostra a situação atual.
  useFocusEffect(reload);
  const past = period === 'past';
  const upcoming = (item: Appointment) =>
    OPEN.has(item.status) && new Date(item.endsAt) > (now ?? new Date());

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
          const items = appointments
            .filter((item) => upcoming(item) !== past)
            .sort((a, b) => (past ? -1 : 1) * a.startsAt.localeCompare(b.startsAt));
          const mine = orders.filter((order) => CLOSED_ORDERS.has(order.status) === past);
          return (
            <View style={{ gap: theme.space[3] }}>
              <Text style={text.heading} accessibilityRole="header">
                Horários
              </Text>
              {items.length === 0 ? (
                <EmptyState
                  icon="calendar-outline"
                  title={past ? 'Nenhum horário anterior' : 'Nenhum horário marcado'}
                  {...(past
                    ? {}
                    : {
                        action: (
                          <Button
                            label="Marcar horário"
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
                <View>
                  {items.map((item) => (
                    <DateRow
                      key={item.id}
                      at={item.startsAt}
                      timeZone={item.timezone}
                      title={formatWhen(item.startsAt, item.timezone)}
                      detail={`${item.itemName} · ${(item.role === 'provider' ? item.customerName : item.businessName) ?? ''}`}
                      status={statusText(item)}
                      accessibilityLabel={`Ver ${item.itemName}, ${formatWhen(item.startsAt, item.timezone)}, ${statusText(item)}`}
                      onPress={() => {
                        router.push({
                          pathname: '/appointments/[appointmentId]',
                          params: { appointmentId: item.id },
                        });
                      }}
                    />
                  ))}
                </View>
              )}
              {mine.length > 0 ? (
                <Text style={text.heading} accessibilityRole="header">
                  Encomendas
                </Text>
              ) : null}
              <View>
                {mine.map((order) => (
                  <DateRow
                    key={order.id}
                    at={order.requestedAt}
                    timeZone={order.timezone}
                    title={`Pedido ${order.number} · ${order.businessName}`}
                    detail={`Retirada ${formatOrderWhen(order.requestedAt, order.timezone)}`}
                    status={ORDER_STATUS[order.status]}
                    accessibilityLabel={`Ver pedido ${order.number}, ${ORDER_STATUS[order.status]}`}
                    onPress={() => {
                      router.push({ pathname: '/orders/[orderId]', params: { orderId: order.id } });
                    }}
                  />
                ))}
              </View>
            </View>
          );
        }}
      </ResourceView>
    </Screen>
  );
}
