import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, text, theme } from '../lib/theme';
import { BackButton } from './BackBar';
import { useSink } from '../lib/motion';

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toLocaleUpperCase('pt-BR'))
    .join('');

/** Imagem de ponta a ponta no topo da tela, ou as iniciais, com o "Voltar" por cima. */
export function HeroImage({
  name,
  uri,
  label,
  height,
}: {
  readonly name: string;
  readonly uri: string | null;
  readonly label?: string;
  readonly height: number;
}) {
  const image = uri ? (
    <Image
      source={{ uri }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label ?? `Imagem de ${name}`}
      resizeMode="cover"
      style={[styles.hero, { height }]}
    />
  ) : (
    <View
      style={[styles.hero, styles.fallback, { height }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Text style={styles.initials}>{initials(name)}</Text>
    </View>
  );
  return (
    <View style={styles.bleed}>
      {image}
      <BackButton floating />
    </View>
  );
}

/** Imagem grande de quem está do outro lado, a situação e o que interessa primeiro. */
export function DetailHero({
  name,
  imageUrl,
  status,
  title,
  children,
}: {
  readonly name: string;
  readonly imageUrl: string | null;
  readonly status: ReactNode;
  readonly title: string;
  readonly children: ReactNode;
}) {
  return (
    <View>
      <HeroImage name={name} uri={imageUrl} height={224} />
      <View style={styles.summary}>
        <View accessibilityLiveRegion="polite">{status}</View>
        <Text style={text.title} accessibilityRole="header">
          {title}
        </Text>
        <View style={{ gap: theme.space[1] }}>{children}</View>
      </View>
    </View>
  );
}

export function DetailRows({
  rows,
}: {
  readonly rows: readonly (readonly [string, string | null])[];
}) {
  return (
    <>
      {rows.map(([term, value]) =>
        value ? (
          <View key={term} accessible>
            <Text style={text.small}>{term}</Text>
            <Text style={text.body}>{value}</Text>
          </View>
        ) : null,
      )}
    </>
  );
}

export function TotalLine({ value }: { readonly value: string }) {
  return (
    <View accessible style={styles.total}>
      <Text style={text.label}>Total</Text>
      <Text style={text.label}>{value}</Text>
    </View>
  );
}

export function ItemLine({ label, price }: { readonly label: string; readonly price: string }) {
  return (
    <View accessible style={styles.line}>
      <Text style={[text.body, styles.grow]}>{label}</Text>
      <Text style={text.small}>{price}</Text>
    </View>
  );
}

/** Uma ação da lista; o formulário dela abre logo abaixo. */
export function ActionRow({
  label,
  open,
  danger = false,
  primary = false,
  onPress,
  children,
}: {
  readonly label: string;
  /** Ausente quando a linha só leva a outro lugar. */
  readonly open?: boolean;
  readonly danger?: boolean;
  /** A ação que se espera agora. */
  readonly primary?: boolean;
  readonly onPress: () => void;
  readonly children?: ReactNode;
}) {
  const sink = useSink();
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={open === undefined ? {} : { expanded: open }}
        onPress={onPress}
        style={({ pressed }) => [
          styles.action,
          primary ? styles.primary : null,
          pressed ? [primary ? styles.primaryPressed : styles.pressed, sink] : null,
        ]}
      >
        <Text
          style={[
            text.label,
            styles.grow,
            danger ? styles.danger : null,
            primary ? styles.inverse : null,
          ]}
        >
          {label}
        </Text>
        <Text
          style={[text.body, primary ? styles.inverse : null]}
          accessibilityElementsHidden
          importantForAccessibility="no"
        >
          {open ? '−' : '›'}
        </Text>
      </Pressable>
      {open ? <View style={styles.form}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  /** Anula o respiro da tela: a imagem vai de borda a borda, colada no topo. */
  bleed: { marginTop: -theme.space[4], marginHorizontal: -theme.space[4] },
  hero: { width: '100%' },
  fallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: theme.color.subtle },
  initials: { fontFamily: fonts.brandSemibold, fontSize: 56, color: theme.color.ink },
  /** Mesmo cartão dos demais, um pouco por cima da imagem. */
  summary: {
    marginTop: -theme.space[6],
    gap: theme.space[2],
    padding: theme.space[4],
    borderWidth: 1,
    borderColor: theme.color.borderSubtle,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.color.raised,
  },
  total: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: theme.space[3],
    paddingTop: theme.space[2],
    borderTopWidth: 1,
    borderTopColor: theme.color.borderSubtle,
  },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: theme.space[3] },
  grow: { flex: 1 },
  action: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[3],
    paddingHorizontal: theme.space[4],
  },
  pressed: { backgroundColor: theme.color.subtle },
  danger: { color: theme.color.error },
  primary: { backgroundColor: theme.color.action },
  primaryPressed: { backgroundColor: theme.color.ink },
  inverse: { color: theme.color.inverse },
  form: { padding: theme.space[4], paddingTop: theme.space[2] },
});
