import { Pressable, StyleSheet, Text } from 'react-native';

import { fonts, theme } from '../lib/theme';
import { Icon, type IconName } from './Icon';

export type ButtonVariant = 'primary' | 'secondary' | 'text' | 'danger';

const colors: Record<ButtonVariant, string> = {
  primary: theme.color.inverse,
  secondary: theme.color.brandPrimary,
  text: theme.color.brandPrimary,
  danger: theme.color.error,
};

/** `compact` usa a largura do texto; o padrão ocupa a linha (ação principal). */
export function Button({
  label,
  onPress,
  variant = 'primary',
  hint,
  icon,
  compact = false,
  accessibilityLabel,
}: {
  readonly label: string;
  readonly onPress: () => void;
  readonly variant?: ButtonVariant;
  readonly hint?: string;
  readonly icon?: IconName;
  readonly compact?: boolean;
  /** Quando o texto visível é curto demais para o leitor de tela. */
  readonly accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={hint}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        compact ? styles.compact : null,
        pressed ? (variant === 'primary' ? styles.primaryPressed : styles.pressed) : null,
      ]}
    >
      {icon ? <Icon name={icon} size={20} color={colors[variant]} /> : null}
      <Text style={[styles.label, { color: colors[variant] }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    flexDirection: 'row',
    gap: theme.space[2],
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.space[5],
    // Folga vertical para a fonte ampliada do sistema; no tamanho padrão o minHeight prevalece.
    paddingVertical: theme.space[2],
  },
  compact: { alignSelf: 'flex-start', minHeight: theme.target.minSize },
  primary: { backgroundColor: theme.color.action },
  primaryPressed: { backgroundColor: theme.color.ink },
  secondary: {
    borderWidth: 1,
    borderColor: theme.color.borderStrong,
    backgroundColor: theme.color.raised,
  },
  text: { paddingHorizontal: theme.space[2] },
  danger: {
    borderWidth: 1,
    borderColor: theme.color.error,
    backgroundColor: theme.color.raised,
  },
  pressed: { backgroundColor: theme.color.subtle },
  label: { fontFamily: fonts.bodySemibold, fontSize: theme.fontSize.md.size, textAlign: 'center' },
});
