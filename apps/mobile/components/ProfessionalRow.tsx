import type { DistanceBucket, Medal as MedalCode } from '@bora-marca/contracts';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DISTANCE_LABEL } from '../lib/distance';
import { text, theme } from '../lib/theme';
import { HighlightAvatar, highlightLabels, highlightStripe, HighlightTags } from './Highlights';

/** A linha inteira abre o perfil; o coração é um botão à parte. */
export function ProfessionalRow({
  name,
  logoUrl,
  verified,
  professional,
  medal = null,
  unclaimed = false,
  distanceBucket,
  action,
  onOpen,
}: {
  readonly name: string;
  readonly logoUrl: string | null;
  readonly verified: boolean;
  /** Destaque pago do plano: marcado em texto e na lateral. */
  readonly professional: boolean;
  /** Nível Ouro ou acima; o Diamante ganha também contorno na foto. Soma ao destaque do plano. */
  readonly medal?: MedalCode | null;
  readonly unclaimed?: boolean;
  readonly distanceBucket: DistanceBucket | null;
  readonly action?: ReactNode;
  readonly onOpen: () => void;
}) {
  const facts = [
    unclaimed ? 'Perfil não verificado' : verified ? 'Cadastro verificado' : null,
    distanceBucket ? DISTANCE_LABEL[distanceBucket] : null,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <View style={[styles.row, professional ? highlightStripe : null]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[name, ...highlightLabels(professional, medal), facts]
          .filter(Boolean)
          .join(', ')}
        onPress={onOpen}
        style={({ pressed }) => [styles.main, pressed ? styles.pressed : null]}
      >
        <HighlightAvatar name={name} uri={logoUrl} medal={medal} />
        <View style={styles.info}>
          <Text style={text.heading}>{name}</Text>
          <HighlightTags professional={professional} medal={medal} />
          {facts ? <Text style={text.small}>{facts}</Text> : null}
        </View>
      </Pressable>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[2],
    borderBottomWidth: 1,
    borderBottomColor: theme.color.borderSubtle,
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[3],
    paddingVertical: theme.space[3],
  },
  pressed: { backgroundColor: theme.color.borderSubtle },
  info: { flex: 1, gap: theme.space[1] },
});
