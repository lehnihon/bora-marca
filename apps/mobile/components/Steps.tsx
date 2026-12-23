import { useFocusEffect } from 'expo-router';
import { type ReactNode, useCallback } from 'react';
import { BackHandler, StyleSheet, Text, View } from 'react-native';

import { text, theme } from '../lib/theme';
import { Button } from './Button';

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
        <View style={styles.bar}>
          <Text style={text.small}>
            Etapa {current} de {total}
          </Text>
          {onBack ? (
            <Button label="Etapa anterior" variant="text" compact onPress={onBack} />
          ) : null}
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
  bar: {
    minHeight: theme.target.minSize,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
