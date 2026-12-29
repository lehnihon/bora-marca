import type { Medal as MedalCode } from '@bora-marca/contracts';
import { StyleSheet, Text, View } from 'react-native';

import { text, theme } from '../lib/theme';
import { LevelIcon } from './LevelIcon';

/** Ordem 1 (Bronze) a 5 (Diamante). */
export const LEVEL_TONES = [
  theme.color.level.bronze,
  theme.color.level.silver,
  theme.color.level.gold,
  theme.color.level.platinum,
  theme.color.level.diamond,
] as const;

export const levelTone = (order: number) => LEVEL_TONES[order - 1] ?? LEVEL_TONES[0];

export const MEDALS: Record<MedalCode, { readonly name: string; readonly order: number }> = {
  gold: { name: 'Ouro', order: 3 },
  platinum: { name: 'Platina', order: 4 },
  diamond: { name: 'Diamante', order: 5 },
};

/** Círculo com o ícone do nível. */
export function LevelMark({
  order,
  size = 48,
}: {
  readonly order: number;
  readonly size?: number;
}) {
  const tone = levelTone(order);
  return (
    <View
      style={[
        styles.mark,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: tone.background },
      ]}
    >
      <LevelIcon order={order} size={size * 0.55} color={tone.foreground} />
    </View>
  );
}

/** Medalha com o nome, para listas e perfil. Não é verificação. */
export function Medal({ medal }: { readonly medal: MedalCode }) {
  const { name, order } = MEDALS[medal];
  const tone = levelTone(order);
  return (
    <View style={[styles.tag, { backgroundColor: tone.background }]}>
      <LevelIcon order={order} size={14} color={tone.foreground} />
      <Text style={[text.small, { color: tone.foreground }]}>{name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  mark: { alignItems: 'center', justifyContent: 'center' },
  tag: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[1],
    paddingHorizontal: theme.space[2],
    borderRadius: theme.radius.sm,
  },
});
