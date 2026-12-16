import { Pressable, StyleSheet, Text } from 'react-native';

import { fonts, theme } from '../lib/theme';

export function Button({
  label,
  onPress,
  variant = 'primary',
  hint,
}: {
  readonly label: string;
  readonly onPress: () => void;
  readonly variant?: 'primary' | 'secondary';
  readonly hint?: string;
}) {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        primary ? styles.primary : styles.secondary,
        pressed ? (primary ? styles.primaryPressed : styles.secondaryPressed) : null,
      ]}
    >
      <Text style={[styles.label, primary ? styles.primaryLabel : styles.secondaryLabel]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.space[5],
    // Folga vertical para a fonte ampliada do sistema; no tamanho padrão o minHeight prevalece.
    paddingVertical: theme.space[2],
  },
  primary: { backgroundColor: theme.color.action },
  primaryPressed: { backgroundColor: theme.color.ink },
  secondary: {
    borderWidth: 2,
    borderColor: theme.color.borderStrong,
    backgroundColor: theme.color.raised,
  },
  secondaryPressed: { backgroundColor: theme.color.subtle },
  label: { fontFamily: fonts.bodySemibold, fontSize: theme.fontSize.md.size },
  primaryLabel: { color: theme.color.inverse },
  secondaryLabel: { color: theme.color.ink },
});
