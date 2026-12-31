import {
  citySchema,
  creditBalanceSchema,
  meResponseSchema,
  myPlanSchema,
  type MeResponse,
  pointsSummarySchema,
  userProfileSchema,
} from '@bora-marca/contracts';
import { useFocusEffect } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { AlertBell } from '../../components/AlertBell';
import { Avatar } from '../../components/Avatar';
import { BrandHero } from '../../components/BrandHero';
import { PhotoButton } from '../../components/form/PhotoButton';
import { Button } from '../../components/Button';
import { ViewerLocation } from '../../components/ViewerLocation';
import { LevelBadge } from '../../components/LevelBadge';
import { ListGroup } from '../../components/ListGroup';
import { ListRow } from '../../components/ListRow';
import { ResourceView } from '../../components/ResourceView';
import { Skeleton } from '../../components/Skeleton';
import { Screen } from '../../components/Screen';
import { Section } from '../../components/Section';
import { PlanBadge } from '../../components/PlanBadge';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { loadFavorites } from '../../lib/api/client-app';
import { endLocalSession } from '../../lib/auth/session';
import { unregisterDevice } from '../../lib/push';
import { routes } from '../../lib/navigation';
import { fonts, text, theme } from '../../lib/theme';
import { useRouter } from '../../lib/router';

const GROUPS = [
  [
    'Meus',
    [
      ['Favoritos', 'heart-outline', routes.favorites],
      ['Minhas propostas', 'chatbubbles-outline', routes.requests],
      ['Minha agenda', 'calendar-outline', routes.appointments],
    ],
  ],
  [
    'Conta',
    [
      ['Pontos e nível', 'ribbon-outline', routes.points],
      ['Planos e assinatura', 'card-outline', routes.plans],
      ['Alertas', 'notifications-outline', '/notifications'],
    ],
  ],
] as const;

/** Números do topo; cada um falha sozinho, sem derrubar a tela. */
async function loadStats() {
  const or = async (value: Promise<string>) => value.catch(() => '–');
  const [credits, favorites] = await Promise.all([
    or(
      api
        .request('/me/credits', creditBalanceSchema)
        .then((c) => `${String(c.balance)}/${String(c.limit)}`),
    ),
    or(loadFavorites().then((items) => String(items.length))),
  ]);
  return [
    { label: 'Propostas', value: credits, href: routes.requests },
    { label: 'Favoritos', value: favorites, href: routes.favorites },
  ] as const;
}

/** Conta: quem é a pessoa, o resumo e os atalhos. O formulário fica em "Editar dados". */
export function AccountScreen() {
  const router = useRouter();
  const me = useResource('me', () => api.request('/me', meResponseSchema));
  const stats = useResource('account-stats', loadStats);
  // Voltar da edição ou dos favoritos mostra o que mudou.
  useFocusEffect(me.reload);
  useFocusEffect(stats.reload);
  const points = useResource('points-summary', () =>
    api.request('/me/points', pointsSummarySchema),
  );
  useFocusEffect(points.reload);
  // Sem o plano a conta continua utilizável; só o selo deixa de aparecer.
  const plan = useResource('my-plan', () => api.request('/me/plan', myPlanSchema));
  useFocusEffect(plan.reload);
  // Cidade em que o bairro é procurado, para ligar ou apagar a localização.
  const city = useResource(
    'account-city',
    async () => (await api.requestPage('/cities?limit=1', citySchema)).items[0]?.slug ?? null,
  );

  async function signOut() {
    await unregisterDevice();
    await endLocalSession();
    router.replace({ pathname: routes.signIn, params: { signed_out: '1' } });
  }

  return (
    <Screen>
      <BrandHero>
        <View style={styles.bell}>
          <AlertBell color={theme.color.inverse} />
        </View>
        {me.resource.status === 'ready' ? (
          <ProfileHeader
            {...me.resource.data}
            paid={plan.resource.status === 'ready' && Boolean(plan.resource.data.customerPro)}
            onPhotoSaved={me.reload}
          />
        ) : (
          <ActivityIndicator
            color={theme.color.inverse}
            accessibilityLabel="Carregando sua conta…"
          />
        )}
      </BrandHero>
      {me.resource.status === 'loading' ? <Skeleton shape="account" /> : null}
      {me.resource.status === 'error' ? (
        <ResourceView
          shape="account"
          resource={me.resource}
          loading="Carregando sua conta…"
          onRetry={me.reload}
        >
          {() => null}
        </ResourceView>
      ) : null}
      {city.resource.status === 'ready' && city.resource.data ? (
        <ViewerLocation city={city.resource.data} onChange={city.reload} />
      ) : null}
      {points.resource.status === 'ready' ? (
        <LevelBadge
          summary={points.resource.data}
          onPress={() => {
            router.push(routes.points);
          }}
        />
      ) : null}
      {stats.resource.status === 'ready' ? (
        <View style={styles.stats}>
          {stats.resource.data.map((item) => (
            <View key={item.label} style={styles.stat}>
              <Text style={text.heading}>{item.value}</Text>
              <Text style={text.small}>{item.label}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {GROUPS.map(([title, links]) => (
        <Section key={title} title={title}>
          <ListGroup>
            {links.map(([label, icon, href]) => (
              <ListRow
                key={label}
                title={label}
                icon={icon}
                onPress={() => {
                  router.push(href);
                }}
              />
            ))}
          </ListGroup>
        </Section>
      ))}
      <Button label="Sair da conta" variant="danger" onPress={() => signOut()} />
    </Screen>
  );
}

function ProfileHeader({
  user,
  profile,
  paid,
  onPhotoSaved,
}: MeResponse & { readonly paid: boolean; readonly onPhotoSaved: () => void }) {
  const router = useRouter();
  return (
    <View style={styles.header}>
      <View>
        <Avatar name={profile.displayName} uri={profile.photoUrl} size={104} round />
        <PhotoButton
          target={{ purpose: 'customer_photo', contextId: profile.id }}
          attach={async (mediaId) => {
            await api.request('/me/photo', userProfileSchema, { method: 'PUT', body: { mediaId } });
            onPhotoSaved();
          }}
        />
      </View>
      <Text style={styles.name} accessibilityRole="header">
        {profile.displayName}
      </Text>
      {paid ? <PlanBadge name="Cliente Pro" /> : null}
      <Text style={styles.email}>{user.email}</Text>
      <Button
        label="Editar dados"
        variant="secondary"
        onPress={() => {
          router.push(routes.editProfile);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bell: { alignItems: 'flex-end' },
  header: { alignItems: 'center', gap: theme.space[2] },
  name: {
    fontFamily: fonts.brandSemibold,
    fontSize: theme.fontSize.xl.size,
    color: theme.color.inverse,
    textAlign: 'center',
  },
  email: { ...text.small, color: theme.color.inverse },
  stats: { flexDirection: 'row', gap: theme.space[2] },
  stat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: theme.space[3],
    borderWidth: 1,
    borderColor: theme.color.borderSubtle,
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.raised,
  },
});
