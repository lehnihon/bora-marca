import { useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { theme } from '../lib/theme';

/** Bloco azul que sai do topo da tela (Início e Conta); a barra do sistema fica clara sobre ele. */
export function BrandHero({ children }: { readonly children: ReactNode }) {
  useFocusEffect(() => {
    StatusBar.setStyle('light');
    return () => {
      StatusBar.setStyle('dark');
    };
  });
  return <View style={styles.hero}>{children}</View>;
}

const styles = StyleSheet.create({
  hero: {
    // Anula o respiro da tela para encostar nas bordas.
    marginTop: -theme.space[4],
    marginHorizontal: -theme.space[4],
    gap: theme.space[4],
    padding: theme.space[4],
    paddingBottom: theme.space[6],
    borderBottomLeftRadius: theme.radius.lg,
    borderBottomRightRadius: theme.radius.lg,
    backgroundColor: theme.color.brandPrimary,
  },
});
