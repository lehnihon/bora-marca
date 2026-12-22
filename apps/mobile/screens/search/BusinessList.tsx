import {
  type BusinessSummary,
  type DistanceBucket,
  whatsappLinkSchema,
} from '@bora-marca/contracts';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Notice } from '../../components/Notice';
import { StatusBadge } from '../../components/StatusBadge';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { formatPrice } from '../../lib/price';
import { text, theme } from '../../lib/theme';

const DISTANCE: Record<DistanceBucket, string> = {
  under_1km: 'menos de 1 km',
  '1_to_2km': 'de 1 a 2 km',
  '2_to_5km': 'de 2 a 5 km',
  '5_to_10km': 'de 5 a 10 km',
  '10_to_20km': 'de 10 a 20 km',
  over_20km: 'mais de 20 km',
};

export function BusinessList({ items }: { readonly items: readonly BusinessSummary[] }) {
  return (
    <View style={styles.list}>
      {items.map((business) => (
        <BusinessRow key={business.id} business={business} />
      ))}
    </View>
  );
}

function BusinessRow({ business }: { readonly business: BusinessSummary }) {
  const router = useRouter();
  const [failure, setFailure] = useState<string | null>(null);
  const items = [...business.services, ...business.products];

  async function openWhatsapp() {
    setFailure(null);
    try {
      const link = await api.request(`/profiles/${business.slug}/whatsapp`, whatsappLinkSchema);
      await Linking.openURL(link.url);
    } catch (error) {
      setFailure(describeApiError(error));
    }
  }

  const canBook = !business.unclaimed && business.services.length > 0;
  const go = (pathname: '/book/[slug]' | '/quote/[slug]' | '/shop/[slug]' | '/reviews/[slug]') => {
    router.push({ pathname, params: { slug: business.slug } });
  };

  return (
    <Card>
      <View style={styles.header}>
        <Avatar name={business.name} uri={business.logoUrl} />
        <View style={styles.title}>
          <Text style={text.heading} accessibilityRole="header">
            {business.name}
          </Text>
          {business.distanceBucket ? (
            <Text style={text.small}>
              Distância aproximada: {DISTANCE[business.distanceBucket]}
            </Text>
          ) : null}
        </View>
      </View>
      {business.verified ? <StatusBadge tone="success" label="Cadastro verificado" /> : null}
      {business.professional ? (
        <Text style={text.small}>
          Destaque do plano Profissional Plus: pesa 25% a mais na busca. Não é verificação.
        </Text>
      ) : null}
      {business.description ? <Text style={text.small}>{business.description}</Text> : null}
      {items.map((item) => (
        <Text key={item.name} style={text.body}>
          {item.name}: {formatPrice(item)}
          {item.priceNote ? ` (${item.priceNote})` : ''}
        </Text>
      ))}
      {business.unclaimed ? (
        <>
          <StatusBadge tone="warning" label="Perfil não verificado" />
          <Text style={text.small}>Não é possível contratar por aqui.</Text>
          <Button
            label="É o meu negócio?"
            variant="secondary"
            hint={`Abre a origem do perfil de ${business.name}`}
            onPress={() => {
              router.push({ pathname: '/unclaimed/[slug]', params: { slug: business.slug } });
            }}
          />
        </>
      ) : (
        <>
          {items.length === 0 ? <Text style={text.small}>Atende sob consulta</Text> : null}
          <Button
            label={canBook ? 'Agendar horário' : 'Pedir orçamento'}
            icon={canBook ? 'calendar-outline' : 'chatbubbles-outline'}
            hint={
              canBook
                ? `Abre os horários de ${business.name}`
                : `Pede um orçamento a ${business.name}`
            }
            onPress={() => {
              go(canBook ? '/book/[slug]' : '/quote/[slug]');
            }}
          />
        </>
      )}
      <View style={styles.actions}>
        {!business.unclaimed ? (
          <>
            <Button
              label="Ver perfil"
              variant="text"
              compact
              hint={`Abre o perfil de ${business.name}`}
              onPress={() => {
                router.push({ pathname: '/profiles/[slug]', params: { slug: business.slug } });
              }}
            />
            {canBook ? (
              <Button
                label="Pedir orçamento"
                variant="text"
                compact
                hint={`Pede um orçamento a ${business.name}`}
                onPress={() => {
                  go('/quote/[slug]');
                }}
              />
            ) : null}
            {business.products.length > 0 ? (
              <Button
                label="Ver produtos"
                variant="text"
                compact
                hint={`Abre os produtos de ${business.name}`}
                onPress={() => {
                  go('/shop/[slug]');
                }}
              />
            ) : null}
            <Button
              label="Avaliações"
              variant="text"
              compact
              hint={`Abre as avaliações de ${business.name}`}
              onPress={() => {
                go('/reviews/[slug]');
              }}
            />
          </>
        ) : null}
        {business.hasWhatsapp ? (
          <Button
            label="Falar no WhatsApp"
            variant="text"
            compact
            hint={`Abre a conversa com ${business.name} fora da Bora Marca`}
            onPress={() => void openWhatsapp()}
          />
        ) : null}
      </View>
      {failure ? <Notice tone="error" live="assertive" title={failure} /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  list: { gap: theme.space[4] },
  header: { flexDirection: 'row', alignItems: 'center', gap: theme.space[3] },
  title: { flex: 1, gap: theme.space[1] },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[1] },
});
