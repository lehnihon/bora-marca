import {
  type BusinessProfile,
  businessProfileSchema,
  whatsappLinkSchema,
} from '@bora-marca/contracts';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Linking, Text, View } from 'react-native';

import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { PhotoStrip } from '../../components/PhotoStrip';
import { Section } from '../../components/Section';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { formatPrice } from '../../lib/price';
import { text, theme } from '../../lib/theme';
import { CorrectionForm } from '../claims/CorrectionForm';

const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'] as const;

export function BusinessProfileScreen({ slug }: { readonly slug: string }) {
  const { resource, reload } = useResource(`profile:${slug}`, () =>
    api.request(`/profiles/${encodeURIComponent(slug)}/details`, businessProfileSchema),
  );
  return (
    <Screen>
      <ResourceView resource={resource} loading="Carregando o perfil…" onRetry={reload}>
        {(profile) => <Profile profile={profile} />}
      </ResourceView>
    </Screen>
  );
}

function Offers({
  title,
  items,
}: {
  readonly title: string;
  readonly items: BusinessProfile['services'];
}) {
  if (items.length === 0) return null;
  return (
    <Section title={title}>
      <Card>
        {items.map((item) => (
          <View key={item.name} style={{ gap: theme.space[2] }}>
            <View accessible style={{ gap: theme.space[1] }}>
              <Text style={text.label}>
                {item.name}: {formatPrice(item)}
                {item.priceNote ? ` (${item.priceNote})` : ''}
              </Text>
              {item.description ? <Text style={text.small}>{item.description}</Text> : null}
            </View>
            <PhotoStrip urls={item.photoUrls} alts={item.photoAlts} of={item.name} size={96} />
          </View>
        ))}
      </Card>
    </Section>
  );
}

function Profile({ profile }: { readonly profile: BusinessProfile }) {
  const router = useRouter();
  const [failure, setFailure] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);
  const { slug, reviews } = profile;
  const open = (
    pathname: '/quote/[slug]' | '/book/[slug]' | '/shop/[slug]' | '/reviews/[slug]',
  ) => {
    router.push({ pathname, params: { slug } });
  };

  async function openWhatsapp() {
    setFailure(null);
    try {
      const link = await api.request(`/profiles/${slug}/whatsapp`, whatsappLinkSchema);
      await Linking.openURL(link.url);
    } catch (error) {
      setFailure(describeApiError(error));
    }
  }

  return (
    <View style={{ gap: theme.space[5] }}>
      {profile.coverUrl ? (
        <Image
          source={{ uri: profile.coverUrl }}
          accessible
          accessibilityRole="image"
          accessibilityLabel={profile.coverAlt ?? `Capa de ${profile.name}`}
          resizeMode="cover"
          style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: theme.radius.md }}
        />
      ) : null}
      <Avatar name={profile.name} uri={profile.logoUrl} size={96} />
      <Heading
        title={profile.name}
        lead={[...profile.categories, profile.neighborhood, profile.cityName]
          .filter(Boolean)
          .join(' · ')}
      />
      <View style={{ gap: theme.space[3] }}>
        <Button
          label="Pedir orçamento"
          onPress={() => {
            open('/quote/[slug]');
          }}
        />
        {profile.services.length > 0 ? (
          <Button
            label="Agendar horário"
            variant="secondary"
            onPress={() => {
              open('/book/[slug]');
            }}
          />
        ) : null}
        {profile.products.length > 0 ? (
          <Button
            label="Ver produtos"
            variant="secondary"
            onPress={() => {
              open('/shop/[slug]');
            }}
          />
        ) : null}
        <Button
          label="Avaliações"
          variant="secondary"
          onPress={() => {
            open('/reviews/[slug]');
          }}
        />
        {profile.hasWhatsapp ? (
          <Button
            label="Falar no WhatsApp"
            variant="secondary"
            hint="Abre a conversa fora da Bora Marca"
            onPress={() => void openWhatsapp()}
          />
        ) : null}
        {failure ? <Notice tone="error" live="assertive" title={failure} /> : null}
      </View>
      {profile.verified ? (
        <Text style={text.small}>
          Cadastro verificado: o responsável comprovou o vínculo com o negócio.
        </Text>
      ) : null}
      {profile.professional ? (
        <Text style={text.small}>Destaque do plano Profissional Plus. Não é uma verificação.</Text>
      ) : null}
      {profile.communityFeatured ? (
        <Text style={text.small}>
          Destaque da comunidade: muitos atendimentos recentes e boas avaliações. Não é uma
          verificação nem um anúncio.
        </Text>
      ) : null}
      {profile.description ? <Text style={text.body}>{profile.description}</Text> : null}
      <Text style={text.body}>
        {reviews.average === null
          ? 'Ainda sem avaliações.'
          : `Média ${reviews.average.toLocaleString('pt-BR')} de 5 · ${String(reviews.count)} ${reviews.count === 1 ? 'avaliação' : 'avaliações'}`}
      </Text>
      <Offers title="Serviços" items={profile.services} />
      <Offers title="Produtos" items={profile.products} />
      {profile.galleryUrls.length > 0 ? (
        <Section title="Fotos">
          <PhotoStrip
            urls={profile.galleryUrls}
            alts={profile.galleryAlts}
            of={profile.name}
            size={104}
          />
        </Section>
      ) : null}
      {profile.hours.length > 0 ? (
        <Section title="Horários">
          <Card>
            {profile.hours.map((slot) => (
              <Text key={`${String(slot.weekday)}-${slot.start}`} style={text.body}>
                {WEEKDAYS[slot.weekday]}: {slot.start} às {slot.end}
              </Text>
            ))}
          </Card>
        </Section>
      ) : null}
      <Button
        label="Informar um erro nesta página"
        variant="text"
        onPress={() => {
          setReporting(!reporting);
        }}
      />
      {reporting ? <CorrectionForm slug={slug} claimed /> : null}
    </View>
  );
}
