import { useContext, useEffect, useRef, type ComponentRef } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, text, theme } from '../../lib/theme';
import { ScrollContext } from '../scroll-context';

export interface SummaryItem {
  readonly name?: string;
  readonly label?: string | undefined;
  readonly message: string;
  readonly focus?: (() => void) | undefined;
}

/**
 * Resumo de erros (DESIGN_SYSTEM §7.2): recebe o foco do leitor de tela a cada envio com erro e
 * cada item leva ao campo. Erros globais (rede, sessão, limite) não têm destino.
 */
export function ErrorSummary({
  items,
  focusKey,
}: {
  readonly items: readonly SummaryItem[];
  readonly focusKey: number;
}) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const hasItems = items.length > 0;
  const reveal = useContext(ScrollContext);
  useEffect(() => {
    if (focusKey === 0 || !hasItems) return;
    if (!ref.current) return;
    reveal?.(ref.current);
    AccessibilityInfo.sendAccessibilityEvent(ref.current, 'focus');
  }, [focusKey, hasItems, reveal]);
  if (!hasItems) return null;
  const fieldCount = items.filter((item) => item.name).length;
  const title =
    fieldCount === 0
      ? 'Não foi possível enviar'
      : fieldCount === 1
        ? 'Há 1 problema para corrigir'
        : `Há ${String(fieldCount)} problemas para corrigir`;
  return (
    <View
      ref={ref}
      accessible={false}
      accessibilityRole="alert"
      testID="error-summary"
      style={styles.box}
    >
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {items.map((item) =>
        item.focus ? (
          <Pressable
            key={`${item.name ?? 'global'}:${item.message}`}
            accessibilityRole="button"
            accessibilityHint="Leva ao campo"
            onPress={item.focus}
            style={styles.item}
          >
            <Text style={styles.link}>
              {item.label ? `${item.label}: ` : ''}
              {item.message}
            </Text>
          </Pressable>
        ) : (
          <Text key={`${item.name ?? 'global'}:${item.message}`} style={[text.body, styles.item]}>
            {item.label ? `${item.label}: ` : ''}
            {item.message}
          </Text>
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: theme.space[1],
    padding: theme.space[4],
    borderWidth: 2,
    borderColor: theme.color.error,
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.errorSurface,
  },
  title: { ...text.heading, color: theme.color.error, fontSize: theme.fontSize.md.size },
  item: { minHeight: theme.target.minSize, justifyContent: 'center' },
  link: { fontFamily: fonts.bodySemibold, color: theme.color.ink, textDecorationLine: 'underline' },
});
