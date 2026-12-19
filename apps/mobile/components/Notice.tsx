import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { text, theme } from '../lib/theme';
import { Icon, type IconName } from './Icon';

type Tone = 'info' | 'success' | 'warning' | 'error';

const tones: Record<Tone, { color: string; background: string; icon: IconName }> = {
  info: {
    color: theme.color.info,
    background: theme.color.infoSurface,
    icon: 'information-circle-outline',
  },
  success: {
    color: theme.color.success,
    background: theme.color.successSurface,
    icon: 'checkmark-circle-outline',
  },
  warning: {
    color: theme.color.warning,
    background: theme.color.warningSurface,
    icon: 'warning-outline',
  },
  error: {
    color: theme.color.error,
    background: theme.color.errorSurface,
    icon: 'alert-circle-outline',
  },
};

/** Aviso com título textual: o estado nunca depende só da cor. */
export function Notice({
  tone,
  title,
  children,
  live,
}: {
  readonly tone: Tone;
  readonly title: string;
  readonly children?: ReactNode;
  readonly live?: 'polite' | 'assertive';
}) {
  return (
    <View
      accessibilityLiveRegion={live}
      accessibilityRole={live === 'assertive' ? 'alert' : undefined}
      style={[styles.box, { backgroundColor: tones[tone].background }]}
    >
      <Icon name={tones[tone].icon} color={tones[tone].color} />
      <View style={styles.body}>
        <Text style={text.label}>{title}</Text>
        {children ? <Text style={text.small}>{children}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    gap: theme.space[3],
    padding: theme.space[4],
    borderRadius: theme.radius.md,
  },
  body: { flex: 1, gap: theme.space[1] },
});
