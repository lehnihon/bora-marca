import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Skeleton } from '../components/Skeleton';
import { theme } from '../lib/theme';

/** Espera pela sessão: só o esqueleto na tela, com o texto anunciado ao leitor de tela. */
export function LoadingScreen({ label }: { readonly label: string }) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.color.canvas }}>
      <View
        accessible
        accessibilityLabel={label}
        accessibilityLiveRegion="polite"
        style={{ padding: theme.space[4] }}
      >
        <Skeleton />
      </View>
    </SafeAreaView>
  );
}
