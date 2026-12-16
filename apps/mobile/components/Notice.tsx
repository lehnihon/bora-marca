import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { text, theme } from '../lib/theme';

type Tone = 'info' | 'success' | 'warning' | 'error';

const tones: Record<Tone, { border: string; background: string }> = {
  info: { border: theme.color.info, background: theme.color.infoSurface },
  success: { border: theme.color.success, background: theme.color.successSurface },
  warning: { border: theme.color.warning, background: theme.color.warningSurface },
  error: { border: theme.color.error, background: theme.color.errorSurface },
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
      style={[
        styles.box,
        { borderLeftColor: tones[tone].border, backgroundColor: tones[tone].background },
      ]}
    >
      <Text style={text.label}>{title}</Text>
      {children ? <Text style={text.small}>{children}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: theme.space[1],
    padding: theme.space[4],
    borderLeftWidth: 4,
    borderRadius: theme.radius.md,
  },
});
