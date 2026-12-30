import {
  citySchema,
  neighborhoodSchema,
  PAGE_LIMIT_MAX,
  type PublicPromotion,
  publicPromotionSchema,
} from '@bora-marca/contracts';
import { useFocusEffect } from 'expo-router';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { z } from 'zod';

import { Avatar } from '../../components/Avatar';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { useRouter } from '../../lib/router';
import { fonts, text, theme } from '../../lib/theme';
import { loadOrigin } from '../../lib/viewer-origin';

const until = (instant: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(instant));

/** As promoções da primeira cidade, no bairro de onde a pessoa está quando ela informou. */
async function loadPromotions(): Promise<PublicPromotion[]> {
  const { items } = await api.requestPage(`/cities?limit=${String(PAGE_LIMIT_MAX)}`, citySchema);
  const city = items[0];
  if (!city) return [];
  const base = `/cities/${encodeURIComponent(city.slug)}`;
  const origin = await loadOrigin();
  const known = origin
    ? (
        await api.requestPage(
          `${base}/neighborhoods?limit=${String(PAGE_LIMIT_MAX)}`,
          neighborhoodSchema,
        )
      ).items.some((item) => item.slug === origin)
    : false;
  const query = origin && known ? `?neighborhood=${encodeURIComponent(origin)}` : '';
  return api.request(`${base}/promotions${query}`, z.array(publicPromotionSchema));
}

/** Imagem ao fundo do banner, com a máscara que mantém o texto branco legível (docs/BRAND.md). */
function Backdrop({ item }: { readonly item: PublicPromotion }) {
  return (
    <>
      {item.imageUrl ? (
        <Image source={{ uri: item.imageUrl }} style={styles.image} />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.fallback]}>
          <Avatar name={item.businessName} uri={item.logoUrl} />
        </View>
      )}
      <View style={[StyleSheet.absoluteFill, styles.shade]} />
    </>
  );
}

/**
 * A primeira promoção em um banner grande e as outras em banners menores colados, com o texto sobre a
 * imagem, abertas a visitantes. Pagos e gratuitos aparecem igual, na ordem da API. Sem promoção ou sem resposta, o bloco não aparece.
 */
export function PromotionsSection() {
  const router = useRouter();
  const width = useWindowDimensions().width;
  const { resource, reload } = useResource('home-promotions', loadPromotions);
  // O bairro pode ter sido informado enquanto a tela estava fora de foco.
  useFocusEffect(reload);
  const [first, ...others] = resource.status === 'ready' ? resource.data : [];
  if (!first) return null;
  const open = (promotionId: string) => {
    router.push({ pathname: '/promotions/[promotionId]', params: { promotionId } });
  };
  return (
    <View style={styles.block}>
      <Text style={styles.hidden} accessibilityRole="header">
        Promoções
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Promoção: ${first.title}, ${first.businessName}, até ${until(first.endsAt)}`}
        style={[
          styles.banner,
          // Altura mínima, não fixa: com fonte ampliada o banner cresce junto com o texto.
          { minHeight: Math.max(208, Math.min(Math.round((width * 9) / 16), 320)) },
        ]}
        onPress={() => {
          open(first.id);
        }}
      >
        <Backdrop item={first} />
        <View style={styles.caption}>
          <Text style={styles.kicker}>Promoção</Text>
          <Text style={styles.title} numberOfLines={2}>
            {first.title}
          </Text>
          <Text style={styles.detail} numberOfLines={2}>
            {first.description}
          </Text>
          <Text style={styles.meta}>
            {first.businessName} · até {until(first.endsAt)}
          </Text>
        </View>
      </Pressable>
      {others.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.row}
        >
          {others.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={`Promoção: ${item.title}, ${item.businessName}`}
              style={[styles.banner, styles.thumb, { width: Math.round(width * 0.4) }]}
              onPress={() => {
                open(item.id);
              }}
            >
              <Backdrop item={item} />
              <Text style={styles.thumbTitle} numberOfLines={2}>
                {item.title}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // De ponta a ponta, anulando o respiro da tela; o filete de 1 separa o destaque dos banners menores.
  block: { marginHorizontal: -theme.space[4], gap: 1 },
  hidden: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  banner: { justifyContent: 'flex-end', overflow: 'hidden' },
  image: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  // O logo fica no alto para o texto, na base, não passar por cima dele.
  fallback: {
    alignItems: 'center',
    paddingTop: theme.space[3],
    backgroundColor: theme.color.subtle,
  },
  shade: { backgroundColor: theme.color.ink, opacity: 0.65 },
  caption: { alignItems: 'flex-start', gap: theme.space[1], padding: theme.space[4] },
  kicker: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    paddingHorizontal: theme.space[2],
    borderRadius: theme.radius.sm,
    overflow: 'hidden',
    backgroundColor: theme.color.accent,
    color: theme.color.ink,
  },
  title: { fontFamily: fonts.brandSemibold, fontSize: 20, color: theme.color.inverse },
  detail: { ...text.small, color: theme.color.inverse },
  meta: { ...text.small, fontFamily: fonts.bodySemibold, color: theme.color.inverse },
  row: { flexGrow: 1, gap: 1 },
  thumb: { flexGrow: 1, minHeight: 112 },
  thumbTitle: {
    ...text.small,
    fontFamily: fonts.bodySemibold,
    color: theme.color.inverse,
    padding: theme.space[2],
  },
});
