import { notificationItemSchema, type NotificationItem } from '@bora-marca/contracts';
import { useFocusEffect, useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import { EmptyState } from '../../components/EmptyState';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Heading } from '../../components/Heading';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { text, theme } from '../../lib/theme';
import { ReminderPreferences } from './ReminderPreferences';

const date = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

const ID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const APPOINTMENT = new RegExp(`^/appointments/(${ID})$`, 'i');
const REQUEST = new RegExp(`^/requests/(${ID})$`, 'i');
const ORDER = new RegExp(`^/orders/(${ID})$`, 'i');
const REVIEWS = /^\/profiles\/([a-z0-9-]+)\/reviews$/;

/** Só destinos conhecidos do app abrem; qualquer outro caminho do aviso fica como texto. */
export function destinationOf(route: string | null) {
  if (!route) return null;
  const appointment = APPOINTMENT.exec(route)?.[1];
  if (appointment) {
    return {
      pathname: '/appointments/[appointmentId]',
      params: { appointmentId: appointment },
    } as const;
  }
  const request = REQUEST.exec(route)?.[1];
  if (request)
    return { pathname: '/requests/[requestId]', params: { requestId: request } } as const;
  const order = ORDER.exec(route)?.[1];
  if (order) return { pathname: '/orders/[orderId]', params: { orderId: order } } as const;
  const reviewed = REVIEWS.exec(route)?.[1];
  if (reviewed) return { pathname: '/reviews/[slug]', params: { slug: reviewed } } as const;
  return null;
}

/** Caixa de avisos: todo aviso chega aqui, com ou sem push no aparelho. */
export function NotificationsScreen() {
  const router = useRouter();
  const { resource, reload } = useResource('my-notifications', async () => {
    const page = await api.requestPage('/me/notifications?limit=50', notificationItemSchema);
    return page.items;
  });
  useFocusEffect(reload);
  return (
    <Screen>
      <Heading title="Avisos" />
      <ResourceView resource={resource} loading="Carregando seus avisos…" onRetry={reload}>
        {(items: NotificationItem[]) =>
          items.length === 0 ? (
            <EmptyState icon="notifications-outline" title="Nenhum aviso por enquanto">
              Lembretes e atualizações de pedidos e horários aparecem aqui.
            </EmptyState>
          ) : (
            <View style={{ gap: theme.space[5] }}>
              {items.map((item) => {
                const destination = destinationOf(item.route);
                return (
                  <Card key={item.id}>
                    <Text style={text.heading} accessibilityRole="header">
                      {item.title}
                    </Text>
                    <Text style={text.body}>{item.body}</Text>
                    <Text style={text.small}>{date.format(new Date(item.createdAt))}</Text>
                    {destination ? (
                      <Button
                        label="Abrir"
                        variant="text"
                        compact
                        hint={item.title}
                        onPress={() => {
                          router.push(destination);
                        }}
                      />
                    ) : null}
                  </Card>
                );
              })}
            </View>
          )
        }
      </ResourceView>
      <ReminderPreferences />
    </Screen>
  );
}
