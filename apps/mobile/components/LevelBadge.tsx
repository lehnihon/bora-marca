import type { PointsSummary } from '@bora-marca/contracts';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { text, theme } from '../lib/theme';
import { LevelMark } from './Medal';

/** O nível da própria conta: medalha, nome, posição entre os níveis e o que falta. */
export function LevelBadge({
  summary,
  onPress,
}: {
  readonly summary: PointsSummary;
  /** Ausente na própria tela de pontos. */
  readonly onPress?: () => void;
}) {
  const { level, levels, points, nextLevel } = summary;
  const position = `Nível ${String(level.order)} de ${String(levels.length)} · ${String(points)} pontos`;
  const missing = nextLevel
    ? `Faltam ${String(nextLevel.minimumPoints - points)} pontos para ${nextLevel.name}.`
    : 'Você está no último nível.';
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'summary'}
      accessibilityLabel={`${level.name}. ${position}. ${missing}`}
      disabled={!onPress}
      onPress={onPress}
      style={styles.box}
    >
      <View style={styles.head}>
        <LevelMark order={level.order} />
        <View style={styles.grow}>
          <Text style={text.heading}>{level.name}</Text>
          <Text style={text.small}>{position}</Text>
        </View>
      </View>
      <View style={styles.bar}>
        {levels.map((item) => (
          <View
            key={item.order}
            style={[styles.step, item.order <= level.order ? styles.done : null]}
          />
        ))}
      </View>
      <Text style={text.small}>{missing}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: theme.space[3],
    padding: theme.space[4],
    borderWidth: 1,
    borderColor: theme.color.borderSubtle,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.color.raised,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: theme.space[3] },
  grow: { flex: 1 },
  bar: { flexDirection: 'row', gap: theme.space[1] },
  step: {
    flex: 1,
    height: theme.space[2],
    borderRadius: 999,
    backgroundColor: theme.color.borderSubtle,
  },
  done: { backgroundColor: theme.color.accent },
});
