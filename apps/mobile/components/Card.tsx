import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { theme } from '../lib/theme';

/** Um objeto ou decisão por cartão; nunca cartão dentro de cartão (DESIGN_SYSTEM §5.3). */
export function Card({ children }: { readonly children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    gap: theme.space[3],
    padding: theme.space[4],
    borderWidth: 1,
    borderColor: theme.color.borderSubtle,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.color.raised,
  },
});
