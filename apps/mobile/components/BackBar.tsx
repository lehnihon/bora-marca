import { Pressable, StyleSheet } from 'react-native';

import { theme } from '../lib/theme';
import { useRouter } from '../lib/router';
import { Icon } from './Icon';

/** Voltar padrão: só a seta, redonda, com o nome no leitor de tela. */
export function BackButton({ floating = false }: { readonly floating?: boolean }) {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Voltar"
      onPress={() => {
        // Quem chegou por link direto não tem para onde voltar: vai ao início.
        if (typeof router.canGoBack === 'function' && !router.canGoBack()) router.replace('/');
        else router.back();
      }}
      style={[styles.button, floating ? styles.floating : null]}
    >
      <Icon name="chevron-back" size={22} color={theme.color.brandPrimary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
    width: theme.target.minSize,
    height: theme.target.minSize,
    borderRadius: theme.target.minSize / 2,
    borderWidth: 1,
    borderColor: theme.color.borderSubtle,
    backgroundColor: theme.color.raised,
  },
  /** Sobre uma imagem. */
  floating: { position: 'absolute', top: theme.space[3], left: theme.space[3] },
});
