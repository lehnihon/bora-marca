import { StyleSheet, Text, View } from 'react-native';

import { text, theme } from '../lib/theme';
import { AlertBell } from './AlertBell';

export function Heading({
  title,
  lead,
  bell = false,
}: {
  readonly title: string;
  readonly lead?: string;
  /** Sino de alertas à direita do título, nas telas das abas. */
  readonly bell?: boolean;
}) {
  return (
    <View style={{ gap: theme.space[2] }}>
      <View style={styles.row}>
        <Text style={[text.title, styles.title]} accessibilityRole="header">
          {title}
        </Text>
        {bell ? <AlertBell /> : null}
      </View>
      {lead ? <Text style={text.lead}>{lead}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.space[3] },
  title: { flex: 1 },
});
