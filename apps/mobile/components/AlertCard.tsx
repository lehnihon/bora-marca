import type { NotificationItem } from '@bora-marca/contracts';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { text, theme } from '../lib/theme';

const when = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

/** Um alerta; o que não foi lido tem ponto, borda e a palavra "Não lido". */
export function AlertCard({
  item,
  onPress,
}: {
  readonly item: NotificationItem;
  readonly onPress?: () => void;
}) {
  const unread = item.readAt === null;
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`${unread ? 'Não lido. ' : ''}${item.title}. ${item.body}`}
      disabled={!onPress}
      onPress={onPress}
      style={[styles.card, unread && styles.unread]}
    >
      {unread ? <View style={styles.dot} /> : null}
      <View style={styles.content}>
        <Text style={unread ? text.heading : text.body}>{item.title}</Text>
        <Text style={text.body}>{item.body}</Text>
        <Text style={text.small}>
          {when.format(new Date(item.createdAt))}
          {unread ? ' · Não lido' : ''}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: theme.space[3],
    padding: theme.space[3],
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.color.borderSubtle,
    backgroundColor: theme.color.raised,
  },
  unread: { borderColor: theme.color.brandPrimary },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 6,
    backgroundColor: theme.color.accent,
  },
  content: { flex: 1, gap: theme.space[1] },
});
