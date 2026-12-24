import { type NotificationItem, notificationItemSchema } from '@bora-marca/contracts';
import { useFocusEffect } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useResource } from '../hooks/useResource';
import { destinationOf, markAlertRead, useUnreadCount } from '../lib/alerts';
import { api } from '../lib/api/client';
import { theme } from '../lib/theme';
import { AlertCard } from './AlertCard';
import { Button } from './Button';
import { Section } from './Section';
import { useRouter } from '../lib/router';

/** Os três alertas não lidos mais recentes; sem nenhum, o bloco não aparece. */
export function RecentAlerts() {
  const router = useRouter();
  const count = useUnreadCount(true);
  const { resource, reload } = useResource(`recent-alerts:${String(count)}`, async () => {
    const page = await api.requestPage(
      '/me/notifications?limit=3&unread=true',
      notificationItemSchema,
    );
    return page.items;
  });
  useFocusEffect(reload);
  if (resource.status !== 'ready' || resource.data.length === 0) return null;

  function open(item: NotificationItem) {
    void markAlertRead(item).then(reload);
    router.push(destinationOf(item.route) ?? '/notifications');
  }

  return (
    <Section title="Alertas">
      <View style={styles.list}>
        {resource.data.map((item) => (
          <AlertCard
            key={item.id}
            item={item}
            onPress={() => {
              open(item);
            }}
          />
        ))}
        <Button
          label="Ver todos os alertas"
          variant="text"
          compact
          onPress={() => {
            router.push('/notifications');
          }}
        />
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({ list: { gap: theme.space[2] } });
