import { StyleSheet, Text, View } from 'react-native';

import { text, theme } from '../lib/theme';
import { AlertBell } from './AlertBell';
import { BackButton } from './BackBar';
import { InfoModal } from './InfoModal';

/** Título da tela, com a explicação atrás do ícone de informação e o sino à direita. */
export function Heading({
  title,
  lead,
  info,
  bell = false,
  back = false,
}: {
  /** Tela interna: o voltar fica à esquerda do título. */
  readonly back?: boolean;
  readonly title: string;
  /** Dado da tela (data, nome, situação): sempre visível. */
  readonly lead?: string;
  /** Explicação da tela: só aparece ao tocar no ícone. */
  readonly info?: string | undefined;
  /** Sino de alertas à direita do título, nas telas das abas. */
  readonly bell?: boolean;
}) {
  return (
    <View style={{ gap: theme.space[2] }}>
      <View style={styles.row}>
        {back ? <BackButton /> : null}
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
        {info ? <InfoModal title={title} info={info} /> : null}
        {bell ? <AlertBell /> : null}
      </View>
      {lead ? <Text style={text.lead}>{lead}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.space[2] },
  title: { flex: 1, minWidth: 0 },
});
