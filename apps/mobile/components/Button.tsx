import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { fonts, theme } from '../lib/theme';
import { Icon, type IconName } from './Icon';
import { useRing } from './PressRing';

type ButtonVariant = 'primary' | 'secondary' | 'text' | 'danger';

const colors: Record<ButtonVariant, string> = {
  primary: theme.color.inverse,
  secondary: theme.color.brandPrimary,
  text: theme.color.brandPrimary,
  danger: theme.color.error,
};

/**
 * `compact` usa a largura do texto; o padrão ocupa a linha (ação principal). Se `onPress` devolve
 * uma promessa, novos toques são ignorados até ela terminar.
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  hint,
  icon,
  compact = false,
  fill = false,
  accessibilityLabel,
}: {
  readonly label: string;
  readonly onPress: () => unknown;
  readonly variant?: ButtonVariant;
  readonly hint?: string;
  readonly icon?: IconName;
  readonly compact?: boolean;
  /** Acompanha a altura do vizinho na mesma linha, quando um texto quebra. */
  readonly fill?: boolean;
  /** Quando o texto visível é curto demais para o leitor de tela. */
  readonly accessibilityLabel?: string;
}) {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);

  const { ring, fire } = useRing(colors[variant === 'primary' ? 'secondary' : variant]);

  async function run(pending: PromiseLike<unknown>) {
    running.current = true;
    setBusy(true);
    try {
      await pending;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  function press() {
    if (running.current) return;
    fire();
    const result = onPress();
    if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
      void run(result as PromiseLike<unknown>);
    }
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={hint}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: busy, busy }}
      disabled={busy}
      onPress={press}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        busy ? styles.busy : null,
        compact ? styles.compact : null,
        fill ? styles.fill : null,
        pressed ? (variant === 'primary' ? styles.primaryPressed : styles.pressed) : null,
      ]}
    >
      {ring}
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
  fill: { flexGrow: 1 },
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
  busy: { opacity: 0.6 },
  label: { fontFamily: fonts.bodySemibold, fontSize: theme.fontSize.md.size, textAlign: 'center' },
});
