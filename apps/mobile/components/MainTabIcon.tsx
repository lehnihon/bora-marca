import { type ColorValue, StyleSheet, Text, View } from 'react-native';

import { fonts, theme } from '../lib/theme';
import { Icon, type IconName } from './Icon';

/** Ação principal das abas: botão âmbar que sobe acima da barra. */
export function MainTabIcon({ icon = 'add' }: { readonly icon?: IconName }) {
  return (
    <View style={styles.circle}>
      <Icon name={icon} size={icon === 'add' ? 30 : 24} color={theme.color.ink} />
    </View>
  );
}

/** Cinco abas não cabem com a fonte muito ampliada: o rótulo cresce até 20%. */
export function TabLabel({ title, color }: { readonly title: string; readonly color: ColorValue }) {
  return (
    <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.label, { color }]}>
      {title}
    </Text>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: fonts.bodySemibold, fontSize: 12 },
  circle: {
    width: 56,
    height: 56,
    marginTop: -28,
    borderRadius: 28,
    borderWidth: 4,
    borderColor: theme.color.raised,
    backgroundColor: theme.color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
