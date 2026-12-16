import { ActivityIndicator, Text, View } from 'react-native';

import { text, theme } from '../lib/theme';

export function LoadingScreen({ label }: { readonly label: string }) {
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: theme.space[3],
        backgroundColor: theme.color.canvas,
      }}
    >
      <ActivityIndicator color={theme.color.action} />
      <Text style={text.body}>{label}</Text>
    </View>
  );
}
