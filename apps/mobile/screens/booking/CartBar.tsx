import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { type CartLine, countLabel, totalLabel } from '../../lib/cart';
import { text, theme } from '../../lib/theme';

/** Resumo e próximo passo, parados no rodapé da tela. */
export function CartBar({
  lines,
  children,
}: {
  readonly lines: readonly CartLine[];
  readonly children: ReactNode;
}) {
  return (
    <View style={styles.bar}>
      <View style={styles.summary} accessibilityLiveRegion="polite">
        {lines.length === 0 ? (
          <Text style={text.body}>Escolha pelo menos um item.</Text>
        ) : (
          <>
            <Text style={text.small}>{countLabel(lines)}</Text>
            <Text style={text.heading}>{totalLabel(lines)}</Text>
          </>
        )}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.space[3],
    padding: theme.space[3],
    borderWidth: 1,
    borderColor: theme.color.borderSubtle,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.color.raised,
  },
  summary: { flex: 1 },
});
