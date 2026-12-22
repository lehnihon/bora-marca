import {
  type ManagedBusinessSummary,
  managedBusinessSummarySchema,
  PAGE_LIMIT_MAX,
} from '@bora-marca/contracts';
import {
  creditBalanceSchema,
  meResponseSchema,
  type MeResponse,
  pointsSummarySchema,
} from '@bora-marca/contracts';
import { useFocusEffect, useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '../../components/Avatar';
import { BrandHero } from '../../components/BrandHero';
import { Icon } from '../../components/Icon';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ListGroup } from '../../components/ListGroup';
import { ListRow } from '../../components/ListRow';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { Section } from '../../components/Section';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { loadFavorites } from '../../lib/api/client-app';
import { endLocalSession } from '../../lib/auth/session';
import { routes } from '../../lib/navigation';
import { fonts, text, theme } from '../../lib/theme';

const GROUPS = [
  [
    'Meus',
    [
      ['Favoritos', 'heart-outline', routes.favorites],
      ['Minhas propostas', 'chatbubbles-outline', routes.requests],
      ['Meus horários e encomendas', 'calendar-outline', routes.appointments],
      ['Meus pedidos de produtos', 'bag-handle-outline', routes.orders],
    ],
  ],
  [
    'Conta',
    [
      ['Pontos e nível', 'ribbon-outline', routes.points],
      ['Planos e assinatura', 'card-outline', routes.plans],
      ['Avisos', 'notifications-outline', '/notifications'],
    ],
  ],
  [
    'Profissional',
    [
      ['Meus negócios', 'storefront-outline', routes.business],
      ['Minhas reivindicações', 'shield-checkmark-outline', '/claims'],
    ],
  ],
] as const;

/** Números do topo; cada um falha sozinho, sem derrubar a tela. */
async function loadStats() {
  const or = async (value: Promise<string>) => value.catch(() => '–');
  const [credits, level, favorites] = await Promise.all([
    or(
      api
        .request('/me/credits', creditBalanceSchema)
        .then((c) => `${String(c.balance)}/${String(c.limit)}`),
    ),
    or(api.request('/me/points', pointsSummarySchema).then((p) => p.level.name)),
    or(loadFavorites().then((items) => String(items.length))),
  ]);
  return [
    { label: 'Propostas', value: credits, href: routes.requests },
    { label: 'Nível', value: level, href: routes.points },
    { label: 'Favoritos', value: favorites, href: routes.favorites },
  ] as const;
}

/** Conta: quem é a pessoa, o resumo e os atalhos. O formulário fica em "Editar dados". */
export function AccountScreen() {
  const router = useRouter();
  const me = useResource('me', () => api.request('/me', meResponseSchema));
  const stats = useResource('account-stats', loadStats);
  const businesses = useResource('managed-businesses', async () => {
    const path = `/me/businesses?limit=${String(PAGE_LIMIT_MAX)}`;
    return (await api.requestPage(path, managedBusinessSummarySchema)).items;
  });
  // Voltar da edição ou dos favoritos mostra o que mudou.
  useFocusEffect(me.reload);
  useFocusEffect(stats.reload);

  async function signOut() {
    await endLocalSession();
    router.replace({ pathname: routes.signIn, params: { signed_out: '1' } });
  }

  return (
    <Screen>
      <BrandHero>
        {me.resource.status === 'ready' ? (
          <ProfileHeader {...me.resource.data} />
        ) : (
          <ActivityIndicator
            color={theme.color.inverse}
            accessibilityLabel="Carregando sua conta…"
          />
        )}
      </BrandHero>
      {me.resource.status === 'error' ? (
        <ResourceView resource={me.resource} loading="Carregando sua conta…" onRetry={me.reload}>
          {() => null}
        </ResourceView>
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
      {businesses.resource.status === 'ready' && businesses.resource.data[0] ? (
        <ProfessionalDoor businesses={businesses.resource.data} />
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
      <Button label="Sair da conta" variant="danger" onPress={() => void signOut()} />
    </Screen>
  );
}

function ProfileHeader({ user, profile }: MeResponse) {
  const router = useRouter();
  return (
    <View style={styles.header}>
      <View>
        <Avatar name={profile.displayName} uri={profile.photoUrl} size={104} round />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Trocar foto"
          onPress={() => {
            router.push(routes.editProfile);
          }}
          style={styles.photoButton}
        >
          <Icon name="add" color={theme.color.ink} />
        </Pressable>
      </View>
      <Text style={styles.name} accessibilityRole="header">
        {profile.displayName}
      </Text>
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

/** Porta para o modo profissional; só aparece a quem administra um negócio. */
function ProfessionalDoor({
  businesses,
}: {
  readonly businesses: readonly ManagedBusinessSummary[];
}) {
  const router = useRouter();
  const [first] = businesses;
  if (!first) return null;
  const many = businesses.length > 1;
  return (
    <Card>
      <Text style={text.heading}>{many ? 'Seus negócios' : first.name}</Text>
      <Button
        label="Abrir meu negócio"
        onPress={() => {
          if (many) router.push(routes.business);
          else router.push({ pathname: '/pro/[businessId]', params: { businessId: first.id } });
        }}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', gap: theme.space[2] },
  photoButton: {
    position: 'absolute',
    right: -6,
    bottom: -6,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: theme.color.accent,
  },
  name: {
    fontFamily: fonts.brandSemibold,
    fontSize: theme.fontSize['2xl'].size,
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
