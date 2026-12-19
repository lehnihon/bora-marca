import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { text, theme } from '../lib/theme';

export function Section({
  title,
  action,
  children,
}: {
  readonly title: string;
  readonly action?: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={[text.heading, styles.title]} accessibilityRole="header">
          {title}
        </Text>
        {action}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: theme.space[3] },
  header: { flexDirection: 'row', alignItems: 'center', gap: theme.space[3] },
  title: { flex: 1 },
});
