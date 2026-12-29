import type { Medal as MedalCode } from '@bora-marca/contracts';
import { StyleSheet, Text, View } from 'react-native';

import { text, theme } from '../lib/theme';
import { Avatar } from './Avatar';
import { LevelIcon } from './LevelIcon';
import { Medal, MEDALS } from './Medal';

/** O que o leitor de tela ouve além do nome. */
export const highlightLabels = (professional: boolean, medal: MedalCode | null) => [
  professional ? 'Destaque' : null,
  medal ? MEDALS[medal].name : null,
];

/** O Diamante ganha contorno na foto e o selo no canto. */
export function HighlightAvatar({
  name,
  uri,
  medal,
}: {
  readonly name: string;
  readonly uri: string | null;
  readonly medal: MedalCode | null;
}) {
  if (medal !== 'diamond') return <Avatar name={name} uri={uri} />;
  return (
    <View style={styles.ring}>
      <Avatar name={name} uri={uri} />
      <View style={styles.corner}>
        <LevelIcon order={5} size={14} color={theme.color.level.diamond.foreground} />
      </View>
    </View>
  );
}

/** Destaques de uma linha de profissional (plano pago e medalha); somam e não mudam a ordem. */
export function HighlightTags({
  professional,
  medal,
}: {
  readonly professional: boolean;
  readonly medal: MedalCode | null;
}) {
  if (!professional && !medal) return null;
  return (
    <View style={styles.tags}>
      {professional ? <Text style={styles.tag}>Destaque</Text> : null}
      {medal ? <Medal medal={medal} /> : null}
    </View>
  );
}

export const highlightStripe = {
  borderLeftWidth: 4,
  borderLeftColor: theme.color.accent,
  paddingLeft: theme.space[3],
} as const;

const styles = StyleSheet.create({
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[1] },
  ring: {
    padding: 2,
    borderWidth: 2,
    borderColor: theme.color.level.diamond.foreground,
    borderRadius: theme.radius.md + 4,
  },
  corner: {
    position: 'absolute',
    right: -6,
    bottom: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.color.level.diamond.background,
  },
  tag: {
    ...text.small,
    alignSelf: 'flex-start',
    paddingHorizontal: theme.space[2],
    borderRadius: theme.radius.sm,
    backgroundColor: theme.color.accent,
    color: theme.color.ink,
    overflow: 'hidden',
  },
});
