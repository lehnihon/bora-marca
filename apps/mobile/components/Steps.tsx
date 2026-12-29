import { useFocusEffect } from 'expo-router';
import { type ReactNode, useCallback } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';

import { text, theme } from '../lib/theme';

/** Números ligados por um traço: cheios os já alcançados, o atual com anel, os próximos vazados. */
function StepNumbers({ current, total }: { readonly current: number; readonly total: number }) {
  return (
    <View
      accessible
      accessibilityLabel={`Etapa ${String(current)} de ${String(total)}`}
      style={styles.numbers}
    >
      {Array.from({ length: total }, (_, index) => index + 1).map((step) => (
        <View key={step} style={styles.item}>
          {step > 1 ? (
            <View style={[styles.line, step <= current ? styles.lineDone : null]} />
          ) : null}
          {/* Só a etapa atual tem anel: um espaço reservado nas outras afastaria o traço. */}
          <View style={step === current ? styles.ring : null}>
            <View style={[styles.circle, step <= current ? styles.circleDone : null]}>
              <Text style={[styles.number, step <= current ? styles.numberDone : null]}>
                {step}
              </Text>
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

/** Uma etapa de um fluxo: onde se está, o que já foi escolhido e como voltar (inclusive pelo Android). */
export function Step({
  current,
  total,
  title,
  summary = [],
  onBack,
  children,
}: {
  readonly current: number;
  readonly total: number;
  readonly title: string;
  readonly summary?: readonly string[];
  readonly onBack?: (() => void) | undefined;
  readonly children: ReactNode;
}) {
  useFocusEffect(
    useCallback(() => {
      if (!onBack) return undefined;
      const listener = BackHandler.addEventListener('hardwareBackPress', () => {
        onBack();
        return true;
      });
      return () => {
        listener.remove();
      };
    }, [onBack]),
  );
  return (
    <View style={styles.box}>
      <View style={styles.head}>
        {/* As colunas laterais iguais mantêm os números no centro, com ou sem o voltar. */}
        <View style={styles.bar}>
          <View style={styles.side}>
            {onBack ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Etapa anterior"
                onPress={onBack}
                style={styles.back}
              >
                <Text style={styles.backMark}>‹</Text>
              </Pressable>
            ) : null}
          </View>
          <StepNumbers current={current} total={total} />
          <View style={styles.side} />
        </View>
        <Text style={text.heading} accessibilityRole="header" accessibilityLiveRegion="polite">
          {title}
        </Text>
        {summary.length > 0 ? <Text style={text.body}>{summary.join(' · ')}</Text> : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: theme.space[5] },
  head: { gap: theme.space[1] },
  numbers: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  item: { flexDirection: 'row', alignItems: 'center' },
  line: { width: theme.space[4], height: 2, backgroundColor: theme.color.borderStrong },
  lineDone: { backgroundColor: theme.color.brandPrimary },
  ring: { padding: 2, borderWidth: 2, borderColor: theme.color.brandPrimary, borderRadius: 999 },
  circle: {
    minWidth: 28,
    minHeight: 28,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: theme.color.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleDone: { borderColor: theme.color.brandPrimary, backgroundColor: theme.color.brandPrimary },
  number: { ...text.body, fontSize: 14, lineHeight: 18, fontWeight: '600' },
  numberDone: { color: theme.color.inverse },
  side: { width: theme.target.minSize },
  back: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.space[2],
    borderWidth: 1,
    borderColor: theme.color.borderSubtle,
  },
  backMark: { fontSize: 28, lineHeight: 32, color: theme.color.brandPrimary },
  bar: {
    minHeight: theme.target.minSize,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
