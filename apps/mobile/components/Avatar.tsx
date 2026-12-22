import { Image, StyleSheet, Text, View } from 'react-native';

import { fonts, theme } from '../lib/theme';

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toLocaleUpperCase('pt-BR'))
    .join('');

/** Imagem principal do negócio ou iniciais; decorativo, o nome vem ao lado. */
export function Avatar({
  name,
  uri,
  size = 52,
  round = false,
}: {
  /** Foto de pessoa: redonda, com o anel âmbar. */
  readonly round?: boolean;
  readonly name: string;
  readonly uri?: string | null | undefined;
  readonly size?: number;
}) {
  const box = {
    width: size,
    height: size,
    borderRadius: round ? size / 2 : theme.radius.md,
    ...(round ? { borderWidth: 4, borderColor: theme.color.accent } : {}),
  };
  if (uri) return <Image source={{ uri }} style={[box, styles.image]} />;
  return (
    <View
      style={[box, styles.fallback]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Text style={[styles.initials, { fontSize: size * 0.36 }]}>{initials(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: { backgroundColor: theme.color.subtle },
  fallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: theme.color.subtle },
  initials: { fontFamily: fonts.brandSemibold, color: theme.color.ink },
});
