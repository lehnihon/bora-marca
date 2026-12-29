import {
  citySchema,
  type Neighborhood,
  neighborhoodSchema,
  PAGE_LIMIT_MAX,
  type PublicPromotion,
  publicPromotionSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { z } from 'zod';

import { Avatar } from '../../components/Avatar';
import { ComboboxField, Form } from '../../components/form';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { neighborhoodFilterEnabled } from '../../lib/features';
import { fonts, text, theme } from '../../lib/theme';
import { useRouter } from '../../lib/router';

/** Valor de “a cidade toda”, porque o seletor não aceita texto vazio. */
const ALL = 'all';
const filterSchema = z.object({ neighborhood: z.string() });

async function loadPromotions(neighborhood: string) {
  const { items } = await api.requestPage(`/cities?limit=${String(PAGE_LIMIT_MAX)}`, citySchema);
  const city = items[0];
  if (!city) {
    return { neighborhoods: [] as Neighborhood[], promotions: [] as PublicPromotion[] };
  }
  const base = `/cities/${encodeURIComponent(city.slug)}`;
  const neighborhoods: Neighborhood[] = neighborhoodFilterEnabled
    ? (
        await api.requestPage(
          `${base}/neighborhoods?limit=${String(PAGE_LIMIT_MAX)}`,
          neighborhoodSchema,
        )
      ).items
    : [];
  const query = neighborhood === ALL ? '' : `?neighborhood=${encodeURIComponent(neighborhood)}`;
  const promotions = await api.request(
    `${base}/promotions${query}`,
    z.array(publicPromotionSchema),
  );
  return { neighborhoods, promotions };
}

/**
 * Promoções ativas da cidade, abertas a visitantes (FR-PROMO). Pagos e gratuitos aparecem igual, na ordem da API, sem
 * selo de patrocínio; o cartão mostra só nome, oferta, categoria e cidade.
 */
export function PromotionsSection() {
  const router = useRouter();
  // Sobra um pedaço do próximo cartão, para se ver que desliza.
  const cardWidth = useWindowDimensions().width * 0.82;
  const [neighborhood, setNeighborhood] = useState(ALL);
  const { resource, reload } = useResource(`home-promotions:${neighborhood}`, () =>
    loadPromotions(neighborhood),
  );
  const [store] = useState(() =>
    createBitStore<{ neighborhood: string }>({
      initialValues: { neighborhood: ALL },
      validation: { resolver: zodResolver(filterSchema) },
    }),
  );
  return (
    <View style={{ gap: theme.space[3] }}>
      <Text style={text.heading} accessibilityRole="header">
        Promoções
      </Text>
      <ResourceView
        shape="cards"
        resource={resource}
        loading="Carregando promoções…"
        onRetry={reload}
      >
        {({ neighborhoods, promotions }) => (
          <View style={{ gap: theme.space[4] }}>
            {neighborhoods.length > 0 ? (
              <Form
                store={store}
                submitLabel="Filtrar por bairro"
                pendingLabel="Filtrando…"
                onSubmit={(values) => {
                  setNeighborhood(values.neighborhood);
                  return Promise.resolve(undefined);
                }}
              >
                <ComboboxField
                  name="neighborhood"
                  label="Bairro"
                  options={[
                    { value: ALL, label: 'A cidade toda' },
                    ...neighborhoods.map((item) => ({ value: item.slug, label: item.name })),
                  ]}
                />
              </Form>
            ) : null}
            {promotions.length === 0 ? (
              <Notice tone="info" title="Nenhuma promoção ativa agora">
                Volte mais tarde: os profissionais publicam promoções quando têm uma oferta.
              </Notice>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                snapToInterval={cardWidth + theme.space[3]}
                decelerationRate="fast"
                contentContainerStyle={{ gap: theme.space[3] }}
              >
                {promotions.map((promotion) => (
                  <View key={promotion.id} style={[banner.card, { width: cardWidth }]}>
                    <View style={banner.body}>
                      <Text style={banner.kicker}>Promoção</Text>
                      <Text style={banner.title}>{promotion.title}</Text>
                      <Text style={banner.detail}>{promotion.businessName}</Text>
                      <Text style={banner.detail}>
                        {promotion.categoryName} · {promotion.cityName}
                      </Text>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Ver promoção"
                        accessibilityHint={`${promotion.title}, ${promotion.businessName}`}
                        onPress={() => {
                          router.push({
                            pathname: '/promotions/[promotionId]',
                            params: { promotionId: promotion.id },
                          });
                        }}
                        style={banner.action}
                      >
                        <Text style={banner.actionText}>Ver promoção</Text>
                      </Pressable>
                    </View>
                    <Avatar name={promotion.businessName} uri={promotion.logoUrl} size={72} />
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        )}
      </ResourceView>
    </View>
  );
}

const banner = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[3],
    padding: theme.space[4],
    borderRadius: theme.radius.lg,
    backgroundColor: theme.color.brandPrimary,
  },
  body: { flex: 1, gap: theme.space[1] },
  kicker: { fontFamily: fonts.bodyBold, fontSize: 14, color: theme.color.accent },
  title: { fontFamily: fonts.brandSemibold, fontSize: 16, color: theme.color.inverse },
  detail: { ...text.small, color: theme.color.inverse },
  action: {
    alignSelf: 'flex-start',
    minHeight: 48,
    justifyContent: 'center',
    marginTop: theme.space[2],
    paddingHorizontal: theme.space[4],
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.accent,
  },
  actionText: { fontFamily: fonts.bodySemibold, fontSize: 14, color: theme.color.ink },
});
