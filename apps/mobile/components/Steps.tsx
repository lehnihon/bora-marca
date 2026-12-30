import { useFocusEffect } from 'expo-router';
import { type ReactNode, useCallback, useLayoutEffect, useState } from 'react';
import { Animated, BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';

import { play } from '../lib/motion';
import { text, theme } from '../lib/theme';

/** Números ligados por um traço: cheios os já alcançados, o atual com anel, os próximos vazados. */
function StepNumbers({
  current,
  total,
  motion,
}: {
  readonly current: number;
  readonly total: number;
  /** Só ao avançar: o traço preenche e o número estoura. */
  readonly motion: Animated.Value | null;
}) {
  return (
    <View
      accessible
      accessibilityLabel={`Etapa ${String(current)} de ${String(total)}`}
      style={styles.numbers}
    >
      {Array.from({ length: total }, (_, index) => index + 1).map((step) => (
        <View key={step} style={styles.item}>
          {step > 1 ? (
            <View style={styles.line}>
              {step <= current ? (
                <Animated.View
                  style={[
                    styles.lineDone,
                    motion && step === current
                      ? {
                          transform: [
                            {
                              scaleX: motion.interpolate({
                                inputRange: [0, 0.7, 1],
                                outputRange: [0, 1, 1],
                              }),
                            },
                          ],
                        }
                      : null,
                  ]}
                />
              ) : null}
            </View>
          ) : null}
          {/* Só a etapa atual tem anel: um espaço reservado nas outras afastaria o traço. */}
          <Animated.View
            style={[
              step === current ? styles.ring : null,
              motion && step === current
                ? {
                    transform: [
                      {
                        scale: motion.interpolate({
                          inputRange: [0, 0.5, 0.8, 1],
                          outputRange: [1, 1, 1.3, 1],
                        }),
                      },
                    ],
                  }
                : null,
            ]}
          >
            <View style={[styles.circle, step <= current ? styles.circleDone : null]}>
              <Text style={[styles.number, step <= current ? styles.numberDone : null]}>
                {step}
              </Text>
            </View>
          </Animated.View>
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
  arriving = false,
  children,
}: {
  readonly current: number;
  readonly total: number;
  readonly title: string;
  readonly summary?: readonly string[];
  readonly onBack?: (() => void) | undefined;
  /** A primeira etapa mostrada já é um avanço: a escolha anterior foi feita em outra tela. */
  readonly arriving?: boolean;
  readonly children: ReactNode;
}) {
  // Para que lado a etapa mudou; ao abrir a tela nada se move.
  const [{ at, move }, setShown] = useState<{ at: number; move: 'forward' | 'back' | null }>(
    () => ({ at: current, move: arriving ? 'forward' : null }),
  );
  if (at !== current) setShown({ at: current, move: current > at ? 'forward' : 'back' });
  const [motion] = useState(() => new Animated.Value(1));
  // Antes da pintura, para a etapa nova não piscar no lugar final.
  useLayoutEffect(() => (move ? play(motion, 500) : undefined), [at, move, motion]);
  const from = move === 'back' ? -theme.space[6] : theme.space[6];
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
          <StepNumbers
            current={current}
            total={total}
            motion={move === 'forward' ? motion : null}
          />
          <View style={styles.side} />
        </View>
        <Text style={text.heading} accessibilityRole="header" accessibilityLiveRegion="polite">
          {title}
        </Text>
        {summary.length > 0 ? <Text style={text.body}>{summary.join(' · ')}</Text> : null}
      </View>
      <Animated.View
        style={[
          styles.content,
          move
            ? {
                opacity: motion.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0, 1, 1] }),
                transform: [
                  {
                    translateX: motion.interpolate({
                      inputRange: [0, 0.7, 1],
                      outputRange: [from, 0, 0],
                    }),
                  },
                ],
              }
            : null,
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: theme.space[5] },
  head: { gap: theme.space[1] },
  numbers: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  item: { flexDirection: 'row', alignItems: 'center' },
  line: { width: theme.space[4], height: 2, backgroundColor: theme.color.borderStrong },
  lineDone: { height: 2, backgroundColor: theme.color.brandPrimary, transformOrigin: 'left' },
  content: { gap: theme.space[5] },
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
