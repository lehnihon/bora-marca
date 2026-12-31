import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, text, theme } from '../lib/theme';
import { Icon } from './Icon';
import { type BadgeTone, StatusBadge } from './StatusBadge';
import { useSink } from '../lib/motion';

/** Linha da agenda: dia em destaque, o que é e a seta. */
export function DateRow({
  at,
  timeZone,
  title,
  detail,
  status,
  tone,
  accessibilityLabel,
  onPress,
}: {
  readonly at: string;
  readonly timeZone: string;
  readonly title: string;
  readonly detail: string;
  readonly status: string;
  readonly tone: BadgeTone;
  readonly accessibilityLabel: string;
  readonly onPress: () => void;
}) {
  const sink = useSink();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed ? [styles.pressed, sink] : null]}
    >
      <View style={styles.square}>
        <Text style={styles.day}>
          {new Intl.DateTimeFormat('pt-BR', { day: '2-digit', timeZone }).format(new Date(at))}
        </Text>
      </View>
      <View style={styles.body}>
        <Text style={text.label}>{title}</Text>
        <Text style={text.body}>{detail}</Text>
        <StatusBadge tone={tone} label={status} />
      </View>
      <Icon name="chevron-forward" size={18} color={theme.color.inkSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[3],
    paddingVertical: theme.space[3],
    borderBottomWidth: 1,
    borderColor: theme.color.borderSubtle,
  },
  pressed: { backgroundColor: theme.color.subtle },
  square: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.subtle,
  },
  day: { fontFamily: fonts.brandSemibold, fontSize: 16, color: theme.color.ink },
  body: { flex: 1, gap: theme.space[1] },
});
