import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { text, theme } from '../lib/theme';
import { AlertBell } from './AlertBell';
import { Icon } from './Icon';

/** Título da tela, com a explicação atrás do ícone de informação e o sino à direita. */
export function Heading({
  title,
  lead,
  info,
  bell = false,
}: {
  readonly title: string;
  /** Dado da tela (data, nome, situação): sempre visível. */
  readonly lead?: string;
  /** Explicação da tela: só aparece ao tocar no ícone. */
  readonly info?: string | undefined;
  /** Sino de alertas à direita do título, nas telas das abas. */
  readonly bell?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ gap: theme.space[2] }}>
      <View style={styles.row}>
        {/* Título de uma palavra encolhe em vez de partir no meio. */}
        <Text
          style={[text.title, styles.title]}
          accessibilityRole="header"
          {...(title.includes(' ')
            ? {}
            : { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.6 })}
        >
          {title}
        </Text>
        {info ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sobre esta tela"
            accessibilityState={{ expanded: open }}
            onPress={() => {
              setOpen(!open);
            }}
            style={styles.button}
          >
            <Icon
              name={open ? 'information-circle' : 'information-circle-outline'}
              size={24}
              color={theme.color.brandPrimary}
            />
          </Pressable>
        ) : null}
        {bell ? <AlertBell /> : null}
      </View>
      {info && open ? (
        <View style={styles.info} accessibilityLiveRegion="polite">
          <Text style={text.body}>{info}</Text>
        </View>
      ) : null}
      {lead ? <Text style={text.lead}>{lead}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.space[1] },
  title: { flex: 1, minWidth: 0 },
  button: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    padding: theme.space[3],
    borderWidth: 1,
    borderColor: theme.color.borderSubtle,
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.raised,
  },
});
