import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { text, theme } from '../lib/theme';
import { Icon, type IconName } from './Icon';

export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  readonly icon: IconName;
  readonly title: string;
  readonly children?: ReactNode;
  readonly action?: ReactNode;
}) {
  return (
    <View style={styles.box}>
      <Icon name={icon} size={36} color={theme.color.inkSecondary} />
      <Text style={[text.heading, styles.center]}>{title}</Text>
      {children ? <Text style={[text.small, styles.center]}>{children}</Text> : null}
      {/* O wrapper encolhe ao conteúdo, para o botão compacto ficar centralizado. */}
      {action ? <View>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', gap: theme.space[3], paddingVertical: theme.space[8] },
  center: { textAlign: 'center' },
});
