import { Text, View } from 'react-native';

import { text, theme } from '../lib/theme';

export function Heading({ title, lead }: { readonly title: string; readonly lead?: string }) {
  return (
    <View style={{ gap: theme.space[2] }}>
      <Text style={text.title} accessibilityRole="header">
        {title}
      </Text>
      {lead ? <Text style={text.lead}>{lead}</Text> : null}
    </View>
  );
}
