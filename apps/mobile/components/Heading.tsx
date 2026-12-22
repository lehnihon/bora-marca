import { StyleSheet, Text, View } from 'react-native';

import { text, theme } from '../lib/theme';

export function Heading({
  title,
  lead,
  city,
}: {
  readonly title: string;
  readonly lead?: string;
  /** Cidade à direita do título, nas telas das abas. */
  readonly city?: string;
}) {
  return (
    <View style={{ gap: theme.space[2] }}>
      <View style={styles.row}>
        <Text style={[text.title, styles.title]} accessibilityRole="header">
          {title}
        </Text>
        {city ? <Text style={text.small}>{city}</Text> : null}
      </View>
      {lead ? <Text style={text.lead}>{lead}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'baseline', gap: theme.space[3] },
  title: { flex: 1 },
});
