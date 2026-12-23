import {
  appointmentSchema,
  type BusinessSummary,
  type FavoriteBusiness,
  type ServiceCategory,
} from '@bora-marca/contracts';
import { useFocusEffect, useRouter } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';

import logo from '../assets/logo-reverse.png';
import { Avatar } from '../components/Avatar';
import { AlertBell } from '../components/AlertBell';
import { BrandHero } from '../components/BrandHero';
import { PushPrompt } from '../components/PushPrompt';
import { RecentAlerts } from '../components/RecentAlerts';
import { CategoryTiles } from '../components/CategoryTiles';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { ResourceView } from '../components/ResourceView';
import { Screen } from '../components/Screen';
import { Section } from '../components/Section';
import { useResource } from '../hooks/useResource';
import { api } from '../lib/api/client';
import { loadBusinesses, loadDirectory, loadFavorites } from '../lib/api/client-app';
import { formatWhen } from '../lib/appointments';
import { authClient } from '../lib/auth/client';
import { routes } from '../lib/navigation';
import { fonts, text, theme } from '../lib/theme';
import { ProfessionalSearch } from './home/ProfessionalSearch';
import { PromotionsSection } from './promotions/PromotionsSection';
import { BusinessList } from './search/BusinessList';

/** Quantos negócios aparecem no início; o resto fica em "Ver tudo". */
const SHOWN = 3;

async function loadMember() {
  const [directory, appointments, favorites] = await Promise.all([
    loadDirectory(),
    api.request('/me/appointments', z.array(appointmentSchema)),
    loadFavorites(),
  ]);
  const businesses = directory ? await loadBusinesses(directory.city.slug) : [];
  const next = appointments
    .filter(
      (item) =>
        item.role === 'customer' &&
        ['confirmed', 'on_the_way', 'in_progress'].includes(item.status) &&
        new Date(item.endsAt) > new Date(),
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
  return {
    next,
    favorites,
    businesses,
    categories: (directory?.categories ?? []).filter((item) => item.parentSlug),
  };
}

/** Início: atalho por profissional, próximo horário, favoritos, promoções e quem atende. */
export function HomeScreen() {
  const session = authClient.useSession();
  return session.data ? <Member /> : <Visitor />;
}

function Hero({ children }: { readonly children: React.ReactNode }) {
  return (
    <BrandHero>
      <View style={styles.brand}>
        <Image
          source={logo}
          accessible
          accessibilityRole="image"
          accessibilityLabel="Bora Marca? — Agendamento de serviços"
          style={styles.logo}
        />
        <AlertBell color={theme.color.inverse} />
      </View>
      <Text style={styles.title} accessibilityRole="header">
        Ache quem faz, perto de você.
      </Text>
      <View style={styles.search}>{children}</View>
    </BrandHero>
  );
}

function Visitor() {
  const router = useRouter();
  return (
    <Screen>
      <Hero>
        <Button
          label="Buscar profissionais"
          icon="search"
          onPress={() => {
            router.push(routes.search);
          }}
        />
      </Hero>
      <View style={styles.row}>
        <Button
          label="Criar conta"
          variant="secondary"
          compact
          onPress={() => {
            router.push(routes.signUp);
          }}
        />
        <Button
          label="Já tenho conta"
          variant="text"
          compact
          onPress={() => {
            router.push(routes.signIn);
          }}
        />
      </View>
      <PromotionsSection />
    </Screen>
  );
}

function Member() {
  const router = useRouter();
  const { resource, reload } = useResource('home', loadMember);
  useFocusEffect(reload);
  const data = resource.status === 'ready' ? resource.data : null;
  return (
    <Screen>
      <Hero>
        <ProfessionalSearch
          professionals={(data?.businesses ?? []).filter((item) => item.bookable)}
        />
      </Hero>
      <RecentAlerts />
      <PushPrompt reason="Avisamos quando um profissional responder ao seu pedido e antes dos seus horários." />
      {data?.next ? (
        <View style={styles.next}>
          <Text style={text.small}>Seu próximo horário</Text>
          <Text style={text.heading} accessibilityRole="header">
            {formatWhen(data.next.startsAt, data.next.timezone)}
          </Text>
          <Text style={text.body}>
            {data.next.itemName} · {data.next.businessName}
          </Text>
          <Button
            label="Detalhes"
            variant="secondary"
            compact
            onPress={() => {
              router.push({
                pathname: '/appointments/[appointmentId]',
                params: { appointmentId: data.next?.id ?? '' },
              });
            }}
          />
        </View>
      ) : null}
      {data ? <Favorites items={data.favorites} /> : null}
      <PromotionsSection />
      <ResourceView resource={resource} loading="Carregando quem atende…" onRetry={reload}>
        {({ categories, businesses, favorites }) => (
          <Directory
            categories={categories}
            businesses={businesses}
            favorites={favorites.map((item) => item.businessId)}
          />
        )}
      </ResourceView>
    </Screen>
  );
}

function Favorites({ items }: { readonly items: readonly FavoriteBusiness[] }) {
  const router = useRouter();
  return (
    <Section
      title="Favoritos"
      action={
        <Button
          label="Ver todos"
          variant="text"
          compact
          onPress={() => {
            router.push(routes.favorites);
          }}
        />
      }
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.favorites}>
          {items.map((item) => (
            <Pressable
              key={item.businessId}
              accessibilityRole="button"
              accessibilityLabel={`${item.bookable ? 'Marcar com' : 'Ver perfil de'} ${item.name}`}
              style={styles.favorite}
              onPress={() => {
                router.push({
                  pathname: item.bookable ? '/book/[slug]' : '/profiles/[slug]',
                  params: { slug: item.slug },
                });
              }}
            >
              <Avatar name={item.name} uri={item.logoUrl} size={64} />
              <Text style={styles.favoriteName} numberOfLines={2}>
                {item.name}
              </Text>
            </Pressable>
          ))}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Adicionar favorito"
            style={styles.favorite}
            onPress={() => {
              router.push(routes.search);
            }}
          >
            <View style={styles.add}>
              <Icon name="add" size={26} color={theme.color.inkSecondary} />
            </View>
            <Text style={styles.favoriteName}>Adicionar</Text>
          </Pressable>
        </View>
      </ScrollView>
    </Section>
  );
}

function Directory({
  categories,
  businesses,
  favorites,
}: {
  readonly categories: readonly ServiceCategory[];
  readonly businesses: readonly BusinessSummary[];
  readonly favorites: readonly string[];
}) {
  const router = useRouter();
  return (
    <View style={{ gap: theme.space[5] }}>
      {categories.length > 0 ? (
        <Section title="Categorias">
          <CategoryTiles
            label="Categorias"
            options={categories.map((item) => ({ value: item.slug, label: item.name }))}
            onChange={() => {
              router.push(routes.search);
            }}
          />
        </Section>
      ) : null}
      <Section title="Quem atende">
        <BusinessList items={businesses.slice(0, SHOWN)} favorites={favorites} />
        <Button
          label="Ver tudo"
          variant="secondary"
          onPress={() => {
            router.push(routes.search);
          }}
        />
      </Section>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  logo: { width: 180, height: 38 },
  title: {
    fontFamily: fonts.brandBold,
    fontSize: theme.fontSize['2xl'].size,
    lineHeight: theme.fontSize['2xl'].lineHeight,
    color: theme.color.inverse,
  },
  next: {
    gap: theme.space[2],
    padding: theme.space[4],
    borderWidth: 1,
    borderLeftWidth: 4,
    borderColor: theme.color.borderSubtle,
    borderLeftColor: theme.color.accent,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.color.raised,
  },
  search: {
    padding: theme.space[3],
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.raised,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] },
  favorites: { flexDirection: 'row', gap: theme.space[3] },
  favorite: { width: 80, alignItems: 'center', gap: theme.space[1] },
  favoriteName: { ...text.small, textAlign: 'center' },
  add: {
    width: 64,
    height: 64,
    borderRadius: theme.radius.md,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: theme.color.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
