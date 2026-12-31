import { StyleSheet, Text, View } from 'react-native';

import { fonts, theme } from '../lib/theme';
import { Icon } from './Icon';

/** Selo do plano pago, no próprio perfil. Mostra o plano ativo; não é verificação. */
export function PlanBadge({ name }: { readonly name: string }) {
  return (
    <View style={styles.badge} accessible accessibilityLabel={`Plano ativo: ${name}`}>
      <Icon name="star" size={16} color={theme.color.ink} />
      <Text style={styles.label}>{name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[1],
    paddingHorizontal: theme.space[3],
    paddingVertical: theme.space[1],
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.accent,
  },
  label: {
    fontFamily: fonts.bodySemibold,
    fontSize: theme.fontSize.sm.size,
    color: theme.color.ink,
  },
});
