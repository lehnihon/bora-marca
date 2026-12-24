import { Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fonts, theme } from '../lib/theme';
import { Icon } from './Icon';
import { useRouter } from '../lib/router';

/** Telas internas: sem barra de título, só o "Voltar" sobre o fundo da própria tela. */
export function BackBar({ back }: { readonly back: boolean }) {
  const router = useRouter();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.bar}>
      {back ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          onPress={() => {
            router.back();
          }}
          style={styles.button}
        >
          <Icon name="chevron-back" size={20} color={theme.color.brandPrimary} />
          <Text style={styles.label}>Voltar</Text>
        </Pressable>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: theme.color.canvas },
  button: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[1],
    minHeight: 48,
    paddingHorizontal: theme.space[4],
  },
  label: { fontFamily: fonts.bodySemibold, fontSize: 14, color: theme.color.brandPrimary },
});
