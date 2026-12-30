import { notificationItemSchema, type NotificationItem } from '@bora-marca/contracts';
import { useFocusEffect } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { AlertCard } from '../../components/AlertCard';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { Heading } from '../../components/Heading';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { destinationOf, markAlertRead, markAllAlertsRead } from '../../lib/alerts';
import { api } from '../../lib/api/client';
import { text, theme } from '../../lib/theme';
import { ReminderPreferences } from './ReminderPreferences';
import { useRouter } from '../../lib/router';

export { destinationOf };

const dayOf = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' });

/** Hoje primeiro, depois o resto, na ordem que veio. */
function groups(items: readonly NotificationItem[]) {
  const today = dayOf.format(new Date());
  const isToday = (item: NotificationItem) => dayOf.format(new Date(item.createdAt)) === today;
  return [
    ['Hoje', items.filter(isToday)],
    ['Antes', items.filter((item) => !isToday(item))],
  ] as const;
}

/** Caixa de alertas: todo aviso chega aqui, com ou sem push no aparelho. */
export function NotificationsScreen() {
  const router = useRouter();
  const { resource, reload } = useResource('my-notifications', async () => {
    const page = await api.requestPage('/me/notifications?limit=50', notificationItemSchema);
    return page.items;
  });
  useFocusEffect(reload);
  return (
    <Screen>
      <Heading back title="Alertas" />
      <ResourceView
        shape="cards"
        resource={resource}
        loading="Carregando seus alertas…"
        onRetry={reload}
      >
        {(items: NotificationItem[]) =>
          items.length === 0 ? (
            <EmptyState icon="notifications-outline" title="Nenhum alerta por enquanto">
              Lembretes e atualizações de pedidos e horários aparecem aqui.
            </EmptyState>
          ) : (
            <View style={styles.list}>
              {items.some((item) => item.readAt === null) ? (
                <Button
                  label="Marcar tudo como lido"
                  variant="text"
                  compact
                  onPress={() => markAllAlertsRead().then(reload, reload)}
                />
              ) : null}
              {groups(items).map(([title, group]) =>
                group.length === 0 ? null : (
                  <View key={title} style={styles.list}>
                    <Text style={text.small} accessibilityRole="header">
                      {title}
                    </Text>
                    {group.map((item) => {
                      const destination = destinationOf(item.route);
                      return (
                        <AlertCard
                          key={item.id}
                          item={item}
                          {...(destination || item.readAt === null
                            ? {
                                onPress: () => {
                                  void markAlertRead(item).then(reload);
                                  if (destination) router.push(destination);
                                },
                              }
                            : {})}
                        />
                      );
                    })}
                  </View>
                ),
              )}
            </View>
          )
        }
      </ResourceView>
      <ReminderPreferences />
    </Screen>
  );
}

const styles = StyleSheet.create({ list: { gap: theme.space[3] } });
