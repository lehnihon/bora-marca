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
import { FavoriteButton } from '../../components/FavoriteButton';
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

export function BusinessList({
  items,
  favorites = [],
}: {
  readonly items: readonly BusinessSummary[];
  /** Ids dos negócios favoritados. */
  readonly favorites?: readonly string[];
}) {
  return (
    <View style={styles.list}>
      {items.map((business) => (
        <BusinessRow
          key={business.id}
          business={business}
          favorite={favorites.includes(business.id)}
        />
      ))}
    </View>
  );
}

function BusinessRow({
  business,
  favorite,
}: {
  readonly business: BusinessSummary;
  readonly favorite: boolean;
}) {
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

  const openProfile = () => {
    router.push({ pathname: '/profiles/[slug]', params: { slug: business.slug } });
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
        {business.unclaimed ? null : (
          <FavoriteButton businessId={business.id} name={business.name} initial={favorite} />
        )}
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
          <View style={styles.actions}>
            {business.bookable ? (
              <Button
                label="Marcar"
                icon="calendar-outline"
                compact
                accessibilityLabel={`Marcar horário com ${business.name}`}
                onPress={() => {
                  router.push({ pathname: '/book/[slug]', params: { slug: business.slug } });
                }}
              />
            ) : null}
            {items.length > 0 ? (
              <Button
                label="Ver catálogo"
                variant="secondary"
                compact
                hint={`Abre o catálogo de ${business.name}`}
                onPress={openProfile}
              />
            ) : null}
            {business.hasWhatsapp ? (
              <Button
                label="WhatsApp"
                variant="secondary"
                compact
                hint={`Abre a conversa com ${business.name} fora da Bora Marca`}
                onPress={() => void openWhatsapp()}
              />
            ) : null}
          </View>
          <Button
            label="Ver perfil"
            variant="text"
            compact
            hint={`Abre o perfil de ${business.name}`}
            onPress={openProfile}
          />
        </>
      )}
      {business.unclaimed && business.hasWhatsapp ? (
        <Button label="WhatsApp" variant="text" compact onPress={() => void openWhatsapp()} />
      ) : null}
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
