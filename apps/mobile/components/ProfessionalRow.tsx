import type { DistanceBucket } from '@bora-marca/contracts';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DISTANCE_LABEL } from '../lib/distance';
import { text, theme } from '../lib/theme';
import { Avatar } from './Avatar';

/** A linha inteira abre o perfil; o coração é um botão à parte. */
export function ProfessionalRow({
  name,
  logoUrl,
  verified,
  professional,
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
    <View style={[styles.row, professional ? styles.highlight : null]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[name, professional ? 'Destaque' : null, facts]
          .filter(Boolean)
          .join(', ')}
        onPress={onOpen}
        style={({ pressed }) => [styles.main, pressed ? styles.pressed : null]}
      >
        <Avatar name={name} uri={logoUrl} />
        <View style={styles.info}>
          <Text style={text.heading}>{name}</Text>
          {professional ? <Text style={styles.tag}>Destaque</Text> : null}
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
  highlight: {
    borderLeftWidth: 4,
    borderLeftColor: theme.color.accent,
    paddingLeft: theme.space[3],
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
