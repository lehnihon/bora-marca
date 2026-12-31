import { Pressable, StyleSheet, Text, View } from 'react-native';

import { text, theme } from '../lib/theme';
import { Icon, type IconName } from './Icon';
import { useSink } from '../lib/motion';

/** Linha de navegação: ícone, título, detalhe e seta. Vai dentro de um `ListGroup`. */
export function ListRow({
  title,
  detail,
  icon,
  onPress,
  accessibilityLabel,
  hint,
}: {
  readonly title: string;
  readonly detail?: string | undefined;
  readonly icon?: IconName;
  readonly onPress: () => void;
  readonly accessibilityLabel?: string;
  readonly hint?: string;
}) {
  const sink = useSink();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (detail ? `${title}, ${detail}` : title)}
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed ? [styles.pressed, sink] : null]}
    >
      {icon ? <Icon name={icon} color={theme.color.brandPrimary} /> : null}
      <View style={styles.body}>
        <Text style={text.label}>{title}</Text>
        {detail ? <Text style={text.small}>{detail}</Text> : null}
      </View>
      <Icon name="chevron-forward" size={18} color={theme.color.inkSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[3],
    paddingHorizontal: theme.space[4],
    paddingVertical: theme.space[3],
  },
  pressed: { backgroundColor: theme.color.subtle },
  body: { flex: 1, gap: theme.space[1] },
});
