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

function Picture({ item, height }: { readonly item: PublicPromotion; readonly height: number }) {
  return item.imageUrl ? (
    <Image source={{ uri: item.imageUrl }} style={[styles.image, { height }]} />
  ) : (
    <View style={[styles.image, styles.fallback, { height }]}>
      <Avatar name={item.businessName} uri={item.logoUrl} />
    </View>
  );
}

/**
 * A primeira promoção em destaque e as outras em miniaturas coladas, abertas a visitantes. Pagos e
 * gratuitos aparecem igual, na ordem da API. Sem promoção ou sem resposta, o bloco não aparece.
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
        onPress={() => {
          open(first.id);
        }}
      >
        <Picture item={first} height={Math.min(Math.round((width * 9) / 16), 320)} />
        <View style={styles.caption}>
          <Text style={styles.kicker}>Promoção</Text>
          <Text style={styles.title}>{first.title}</Text>
          <Text style={styles.detail}>
            {first.businessName} · até {until(first.endsAt)}
          </Text>
        </View>
      </Pressable>
      {others.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {others.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={`Promoção: ${item.title}, ${item.businessName}`}
              style={[styles.thumb, { width: Math.round(width * 0.4) }]}
              onPress={() => {
                open(item.id);
              }}
            >
              <Picture item={item} height={96} />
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
  // De ponta a ponta, anulando o respiro da tela.
  block: { marginHorizontal: -theme.space[4] },
  hidden: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  image: { width: '100%' },
  fallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: theme.color.subtle },
  caption: {
    gap: theme.space[1],
    paddingHorizontal: theme.space[4],
    paddingVertical: theme.space[3],
    backgroundColor: theme.color.brandPrimary,
  },
  kicker: { fontFamily: fonts.bodyBold, fontSize: 14, color: theme.color.accent },
  title: { fontFamily: fonts.brandSemibold, fontSize: 18, color: theme.color.inverse },
  detail: { ...text.small, color: theme.color.inverse },
  thumb: {
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: theme.color.borderSubtle,
    backgroundColor: theme.color.raised,
  },
  thumbTitle: { ...text.small, color: theme.color.ink, padding: theme.space[2] },
});
