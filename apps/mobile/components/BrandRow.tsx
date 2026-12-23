import { Image, StyleSheet, View } from 'react-native';

import logo from '../assets/logo-reverse.png';
import { theme } from '../lib/theme';
import { AlertBell } from './AlertBell';

/** Logo e sino sobre o bloco azul, iguais no Início do cliente e no Hoje do profissional. */
export function BrandRow() {
  return (
    <View style={styles.brand}>
      <Image
        source={logo}
        accessible
        accessibilityRole="image"
        accessibilityLabel="Bora Marca? — Agendamento de serviços"
        style={styles.logo}
      />
      <AlertBell color={theme.color.inverse} />
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  logo: { width: 180, height: 38 },
});
