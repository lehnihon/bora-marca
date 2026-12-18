import {
  type BusinessSummary,
  type DistanceBucket,
  whatsappLinkSchema,
} from '@bora-marca/contracts';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Linking, StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Notice } from '../../components/Notice';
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
    <View>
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

  return (
    <View style={styles.row}>
      {/* Decorativa: o nome vem logo abaixo. */}
      {business.logoUrl ? <Image source={{ uri: business.logoUrl }} style={styles.logo} /> : null}
      <Text style={text.heading} accessibilityRole="header">
        {business.name}
      </Text>
      {business.description ? <Text style={text.small}>{business.description}</Text> : null}
      {items.map((item) => (
        <Text key={item.name} style={text.body}>
          {item.name}: {formatPrice(item)}
          {item.priceNote ? ` (${item.priceNote})` : ''}
        </Text>
      ))}
      {business.unclaimed ? (
        <Text style={text.small}>Perfil não verificado. Não é possível contratar por aqui.</Text>
      ) : items.length === 0 ? (
        <Text style={text.small}>Atende sob consulta</Text>
      ) : null}
      {business.distanceBucket ? (
        <Text style={text.small}>Distância aproximada: {DISTANCE[business.distanceBucket]}</Text>
      ) : null}
      {!business.unclaimed && business.services.length > 0 ? (
        <Button
          label="Agendar horário"
          hint={`Abre os horários de ${business.name}`}
          onPress={() => {
            router.push({ pathname: '/book/[slug]', params: { slug: business.slug } });
          }}
        />
      ) : null}
      {!business.unclaimed ? (
        <Button
          label="Ver produtos"
          variant="secondary"
          hint={`Abre os produtos de ${business.name}`}
          onPress={() => {
            router.push({ pathname: '/shop/[slug]', params: { slug: business.slug } });
          }}
        />
      ) : null}
      {business.hasWhatsapp ? (
        <Button
          label="Falar no WhatsApp"
          variant="secondary"
          hint={`Abre a conversa com ${business.name} fora da Bora Marca`}
          onPress={() => void openWhatsapp()}
        />
      ) : null}
      {failure ? <Notice tone="error" live="assertive" title={failure} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  logo: { width: 56, height: 56, borderRadius: theme.radius.md },
  row: {
    gap: theme.space[2],
    paddingVertical: theme.space[4],
    borderTopWidth: 1,
    borderTopColor: theme.color.borderSubtle,
  },
});
