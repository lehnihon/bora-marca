import {
  citySchema,
  PAGE_LIMIT_MAX,
  type PublicPromotion,
  publicPromotionSchema,
} from '@bora-marca/contracts';
import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { z } from 'zod';

import { Button } from '../../components/Button';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { text, theme } from '../../lib/theme';

async function loadPromotions() {
  const { items } = await api.requestPage(`/cities?limit=${String(PAGE_LIMIT_MAX)}`, citySchema);
  const city = items[0];
  if (!city) return { city: null, promotions: [] as PublicPromotion[] };
  const promotions = await api.request(
    `/cities/${encodeURIComponent(city.slug)}/promotions`,
    z.array(publicPromotionSchema),
  );
  return { city, promotions };
}

/**
 * Promoções ativas da cidade, abertas a visitantes (FR-PROMO). Pagos e gratuitos aparecem igual, na ordem da API, sem
 * selo de patrocínio; o cartão mostra só nome, oferta, categoria e cidade.
 */
export function PromotionsSection() {
  const router = useRouter();
  const { resource, reload } = useResource('home-promotions', loadPromotions);
  return (
    <View style={{ gap: theme.space[3] }}>
      <Text style={text.heading} accessibilityRole="header">
        Promoções perto de você
      </Text>
      <ResourceView resource={resource} loading="Carregando promoções…" onRetry={reload}>
        {({ promotions }) =>
          promotions.length === 0 ? (
            <Notice tone="info" title="Nenhuma promoção ativa agora">
              Volte mais tarde: os profissionais publicam promoções quando têm uma oferta.
            </Notice>
          ) : (
            <View style={{ gap: theme.space[4] }}>
              {promotions.map((promotion) => (
                <View key={promotion.id} style={{ gap: theme.space[1] }}>
                  <Text style={text.label}>{promotion.title}</Text>
                  <Text style={text.body}>{promotion.businessName}</Text>
                  <Text style={text.small}>
                    {promotion.categoryName} · {promotion.cityName}
                  </Text>
                  <Button
                    label="Ver promoção"
                    variant="secondary"
                    hint={`${promotion.title}, ${promotion.businessName}`}
                    onPress={() => {
                      router.push({
                        pathname: '/promotions/[promotionId]',
                        params: { promotionId: promotion.id },
                      });
                    }}
                  />
                </View>
              ))}
            </View>
          )
        }
      </ResourceView>
    </View>
  );
}
