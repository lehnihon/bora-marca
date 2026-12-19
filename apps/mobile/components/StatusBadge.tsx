import { StyleSheet, Text, View } from 'react-native';

import { fonts, theme } from '../lib/theme';
import { Icon, type IconName } from './Icon';

export type BadgeTone = 'info' | 'success' | 'warning' | 'error' | 'neutral';

const tones: Record<BadgeTone, { color: string; background: string; icon: IconName }> = {
  info: { color: theme.color.info, background: theme.color.infoSurface, icon: 'time-outline' },
  success: {
    color: theme.color.success,
    background: theme.color.successSurface,
    icon: 'checkmark-circle-outline',
  },
  warning: {
    color: theme.color.warning,
    background: theme.color.warningSurface,
    icon: 'alert-circle-outline',
  },
  error: {
    color: theme.color.error,
    background: theme.color.errorSurface,
    icon: 'close-circle-outline',
  },
  neutral: {
    color: theme.color.inkSecondary,
    background: theme.color.subtle,
    icon: 'ellipse-outline',
  },
};

/** Estado em texto e ícone, nunca só por cor. */
export function StatusBadge({ tone, label }: { readonly tone: BadgeTone; readonly label: string }) {
  const style = tones[tone];
  return (
    <View style={[styles.badge, { backgroundColor: style.background }]}>
      <Icon name={style.icon} size={16} color={style.color} />
      <Text style={[styles.label, { color: style.color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[1],
    paddingHorizontal: theme.space[2],
    paddingVertical: theme.space[1],
    borderRadius: theme.radius.sm,
  },
  label: {
    fontFamily: fonts.bodySemibold,
    fontSize: theme.fontSize.sm.size,
    lineHeight: theme.fontSize.sm.lineHeight,
  },
});
