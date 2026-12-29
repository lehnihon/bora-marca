import { Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fonts, theme } from '../lib/theme';
import { Icon } from './Icon';
import { useRouter } from '../lib/router';

export function BackButton({ floating = false }: { readonly floating?: boolean }) {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Voltar"
      onPress={() => {
        router.back();
      }}
      style={[styles.button, floating ? styles.floating : null]}
    >
      <Icon name="chevron-back" size={20} color={theme.color.brandPrimary} />
      <Text style={styles.label}>Voltar</Text>
    </Pressable>
  );
}

/** Telas internas: sem barra de título, só o "Voltar" sobre o fundo da própria tela. */
export function BackBar({ back }: { readonly back: boolean }) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.bar}>
      {back ? <BackButton /> : null}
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
  /** Sobre uma imagem: fundo próprio para o texto continuar legível. */
  floating: {
    position: 'absolute',
    top: theme.space[3],
    left: theme.space[3],
    borderRadius: 999,
    backgroundColor: theme.color.raised,
  },
  label: { fontFamily: fonts.bodySemibold, fontSize: 14, color: theme.color.brandPrimary },
});
