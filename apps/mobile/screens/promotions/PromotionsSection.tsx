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
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { z } from 'zod';

import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { ComboboxField, Form } from '../../components/form';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { neighborhoodFilterEnabled } from '../../lib/features';
import { text, theme } from '../../lib/theme';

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
        Promoções perto de você
      </Text>
      <ResourceView resource={resource} loading="Carregando promoções…" onRetry={reload}>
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
              <View style={{ gap: theme.space[4] }}>
                {promotions.map((promotion) => (
                  <Card key={promotion.id}>
                    <Text style={text.label}>{promotion.title}</Text>
                    <Text style={text.body}>{promotion.businessName}</Text>
                    <Text style={text.small}>
                      {promotion.categoryName} · {promotion.cityName}
                    </Text>
                    <Button
                      label="Ver promoção"
                      variant="text"
                      compact
                      hint={`${promotion.title}, ${promotion.businessName}`}
                      onPress={() => {
                        router.push({
                          pathname: '/promotions/[promotionId]',
                          params: { promotionId: promotion.id },
                        });
                      }}
                    />
                  </Card>
                ))}
              </View>
            )}
          </View>
        )}
      </ResourceView>
    </View>
  );
}
