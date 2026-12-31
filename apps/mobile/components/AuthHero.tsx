import { Image, StyleSheet, Text } from 'react-native';

import logo from '../assets/logo-reverse.png';
import { fonts, text, theme } from '../lib/theme';
import { BackButton } from './BackBar';
import { BrandHero } from './BrandHero';

/** Alto das telas de entrada: voltar, marca e o título da tela. */
export function AuthHero({ title, lead }: { readonly title: string; readonly lead: string }) {
  return (
    <BrandHero>
      <BackButton />
      <Image
        source={logo}
        accessible
        accessibilityRole="image"
        accessibilityLabel="Bora Marca? — Agendamento de serviços"
        style={styles.logo}
      />
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      <Text style={styles.lead}>{lead}</Text>
    </BrandHero>
  );
}

const styles = StyleSheet.create({
  logo: { width: 210, height: 44 },
  title: {
    fontFamily: fonts.brandBold,
    fontSize: theme.fontSize.xl.size,
    lineHeight: theme.fontSize.xl.lineHeight,
    color: theme.color.inverse,
  },
  lead: { ...text.body, color: theme.color.inverse },
});
