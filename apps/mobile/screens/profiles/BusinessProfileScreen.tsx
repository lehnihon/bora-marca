import {
  type BusinessProfile,
  businessProfileSchema,
  formatCartParam,
  whatsappLinkSchema,
} from '@bora-marca/contracts';
import { useState } from 'react';
import { Linking, Pressable, Share, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { BackButton } from '../../components/BackBar';
import { Medal } from '../../components/Medal';
import { HeroImage } from '../../components/Detail';
import { FavoriteButton } from '../../components/FavoriteButton';
import { Heading } from '../../components/Heading';
import { Icon, type IconName } from '../../components/Icon';
import { Notice } from '../../components/Notice';
import { PhotoStrip } from '../../components/PhotoStrip';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { Section } from '../../components/Section';
import { Stars } from '../../components/Stars';
import { useAccountType } from '../../hooks/useAccountType';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { loadFavorites } from '../../lib/api/client-app';
import { describeApiError } from '../../lib/api/errors';
import { linesOf, type Quantities, quantitiesFrom, toInput } from '../../lib/cart';
import { DISTANCE_LABEL } from '../../lib/distance';
import { webUrl } from '../../lib/env';
import { openingLabel } from '../../lib/open-hours';
import { useRouter } from '../../lib/router';
import { text, theme } from '../../lib/theme';
import { withOrigin } from '../../lib/viewer-origin';
import { CartBar } from '../booking/CartBar';
import { ItemList } from '../booking/ItemList';
import { CorrectionForm } from '../claims/CorrectionForm';
import { ReviewList } from '../reviews/ReviewList';
import { type ProfileTab, ProfileTabs } from './ProfileTabs';

const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'] as const;

interface Props {
  readonly slug: string;
  readonly tab?: ProfileTab;
  /** Carrinho já começado (`id:quantidade`). */
  readonly chosen?: string | undefined;
}

export function BusinessProfileScreen({ slug, tab = 'about', chosen }: Props) {
  const { resource, reload } = useResource(`profile:${slug}`, () =>
    withOrigin(`/profiles/${encodeURIComponent(slug)}/details`).then((path) =>
      api.request(path, businessProfileSchema),
    ),
  );
  if (resource.status === 'ready') {
    return <Profile key={tab} profile={resource.data} tab={tab} chosen={chosen} />;
  }
  return (
    <Screen>
      <BackButton />
      <ResourceView
        shape="profile"
        resource={resource}
        loading="Carregando o perfil…"
        onRetry={reload}
      >
        {() => null}
      </ResourceView>
    </Screen>
  );
}

function Profile({
  profile,
  tab,
  chosen,
}: {
  readonly profile: BusinessProfile;
  readonly tab: ProfileTab;
  readonly chosen?: string | undefined;
}) {
  const router = useRouter();
  // Quem atende vê a página, mas não contrata (ADR 0026).
  const canHire = useAccountType() !== 'professional';
  const [failure, setFailure] = useState<string | null>(null);
  const [quantities, setQuantities] = useState<Quantities>(() => quantitiesFrom(chosen));
  const tabs: ProfileTab[] =
    profile.items.length === 0 ? ['about', 'reviews'] : ['about', 'items', 'reviews'];
  const [current, setCurrent] = useState<ProfileTab>(tabs.includes(tab) ? tab : 'about');
  const liked = useResource(`favorite:${profile.id}`, loadFavorites).resource;
  const { slug, reviews } = profile;
  const canAdd = (item: BusinessProfile['items'][number]) =>
    canHire && (item.action === 'order' || (item.action === 'book' && profile.acceptsBooking));
  const lines = linesOf(profile.items.filter(canAdd), quantities);
  const hero = profile.coverUrl ?? profile.logoUrl;
  const opening = openingLabel(profile.hours, profile.timezone);

  async function openWhatsapp(item?: string) {
    setFailure(null);
    try {
      const query = item ? `?item=${encodeURIComponent(item)}` : '';
      const link = await api.request(`/profiles/${slug}/whatsapp${query}`, whatsappLinkSchema);
      await Linking.openURL(link.url);
    } catch (error) {
      setFailure(describeApiError(error));
    }
  }

  return (
    <Screen
      footer={
        current === 'items' && lines.length > 0 ? (
          <CartBar lines={lines}>
            <Button
              label="Escolher dia e hora"
              compact
              onPress={() => {
                router.push({
                  pathname: '/book/[slug]',
                  params: { slug, items: formatCartParam(toInput(lines)) },
                });
              }}
            />
          </CartBar>
        ) : undefined
      }
    >
      <View>
        <HeroImage
          name={profile.name}
          uri={hero}
          height={256}
          label={
            profile.coverUrl
              ? (profile.coverAlt ?? `Capa de ${profile.name}`)
              : `Imagem de ${profile.name}`
          }
        />
        <View style={styles.heroActions}>
          {profile.hasWhatsapp ? (
            <IconButton
              name="logo-whatsapp"
              label="Conversar no WhatsApp"
              onPress={() => void openWhatsapp()}
            />
          ) : null}
          {webUrl ? (
            <IconButton
              name="share-outline"
              label={`Compartilhar ${profile.name}`}
              onPress={() =>
                void Share.share({ message: `${profile.name}: ${webUrl ?? ''}/profiles/${slug}` })
              }
            />
          ) : null}
          {canHire && liked.status === 'ready' ? (
            <View style={styles.round}>
              <FavoriteButton
                businessId={profile.id}
                name={profile.name}
                initial={liked.data.some((item) => item.businessId === profile.id)}
              />
            </View>
          ) : null}
        </View>
      </View>
      <View style={styles.sheet}>
        {profile.coverUrl && profile.logoUrl ? (
          <Avatar name={profile.name} uri={profile.logoUrl} />
        ) : null}
        <View style={{ flex: 1, gap: theme.space[1] }}>
          <Heading title={profile.name} />
          {reviews.average === null ? (
            <Text style={text.small}>Ainda sem avaliações.</Text>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space[2] }}>
              <Text style={text.label}>{reviews.average.toLocaleString('pt-BR')}</Text>
              <Stars value={reviews.average} />
              <Text style={text.small}>
                ({String(reviews.count)} {reviews.count === 1 ? 'avaliação' : 'avaliações'})
              </Text>
            </View>
          )}
          <Text style={text.small}>
            {[
              ...profile.categories,
              profile.neighborhood,
              profile.cityName,
              profile.distanceBucket ? DISTANCE_LABEL[profile.distanceBucket] : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          {opening ? <Text style={text.label}>{opening}</Text> : null}
          {profile.diamond ? (
            <View style={{ gap: theme.space[1] }}>
              <Medal medal="diamond" />
              <Text style={text.small}>
                Nível mais alto de participação. Não é uma verificação.
              </Text>
            </View>
          ) : null}
          {profile.professional ? (
            <Text style={text.small}>
              Destaque do plano Profissional Plus. Não é uma verificação.
            </Text>
          ) : null}
        </View>
      </View>
      {failure ? <Notice tone="error" live="assertive" title={failure} /> : null}
      <ProfileTabs tabs={tabs} current={current} onChange={setCurrent} />
      {current === 'items' ? (
        <ItemList
          items={profile.items.map((item) => ({
            ...item,
            photos: item.photoUrls.map((url, index) => ({
              url,
              alt: item.photoAlts[index] ?? `Foto ${String(index + 1)} de ${item.name}`,
            })),
          }))}
          quantities={quantities}
          canAdd={canAdd}
          onChange={(itemId, quantity) => {
            setQuantities((value) => ({ ...value, [itemId]: quantity }));
          }}
          aside={
            profile.hasWhatsapp
              ? (item) =>
                  item.priceType === 'fixed' ? null : (
                    <Button
                      label="Consultar preço"
                      variant="text"
                      compact
                      accessibilityLabel={`Consultar preço de ${item.name}`}
                      onPress={() => openWhatsapp(item.name)}
                    />
                  )
              : undefined
          }
        />
      ) : current === 'reviews' ? (
        <ReviewList slug={slug} />
      ) : (
        <About profile={profile} />
      )}
    </Screen>
  );
}

function IconButton({
  name,
  label,
  onPress,
}: {
  readonly name: IconName;
  readonly label: string;
  readonly onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.round}
    >
      <Icon name={name} size={22} color={theme.color.ink} />
    </Pressable>
  );
}

function About({ profile }: { readonly profile: BusinessProfile }) {
  const [reporting, setReporting] = useState(false);
  return (
    <View style={{ gap: theme.space[5] }}>
      {profile.description ? <Text style={text.body}>{profile.description}</Text> : null}
      {profile.verified ? (
        <Text style={text.small}>
          Cadastro verificado: o responsável comprovou o vínculo com o negócio.
        </Text>
      ) : null}
      {profile.communityFeatured ? (
        <Text style={text.small}>
          Destaque da comunidade: muitos atendimentos recentes e boas avaliações. Não é uma
          verificação nem um anúncio.
        </Text>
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
      <Button
        label="Informar um erro nesta página"
        variant="text"
        onPress={() => {
          setReporting(!reporting);
        }}
      />
      {reporting ? <CorrectionForm slug={profile.slug} claimed /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  /** Sobe sobre a imagem com os cantos de cima arredondados, como no web. */
  sheet: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.space[3],
    marginTop: -(theme.space[5] + theme.space[6]),
    marginHorizontal: -theme.space[4],
    paddingHorizontal: theme.space[4],
    paddingTop: theme.space[5],
    borderTopLeftRadius: theme.space[4],
    borderTopRightRadius: theme.space[4],
    backgroundColor: theme.color.canvas,
  },
  heroActions: {
    position: 'absolute',
    // A imagem sobe o respiro da tela; os botões acompanham o topo dela.
    top: theme.space[3] - theme.space[4],
    right: 0,
    flexDirection: 'row',
    gap: theme.space[2],
  },
  round: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.target.minSize / 2,
    backgroundColor: theme.color.raised,
  },
});
