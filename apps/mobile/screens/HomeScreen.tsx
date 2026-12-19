import { managedBusinessSummarySchema, PAGE_LIMIT_MAX } from '@bora-marca/contracts';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../components/Button';
import { ListGroup } from '../components/ListGroup';
import { ListRow } from '../components/ListRow';
import { Screen } from '../components/Screen';
import { Section } from '../components/Section';
import { useResource } from '../hooks/useResource';
import { api } from '../lib/api/client';
import { authClient } from '../lib/auth/client';
import { routes } from '../lib/navigation';
import { text, theme } from '../lib/theme';
import { PromotionsSection } from './promotions/PromotionsSection';

/** Início: busca em destaque, atalhos e promoções reais; sem profissionais fictícios. */
export function HomeScreen() {
  const router = useRouter();
  const session = authClient.useSession();
  return (
    <Screen>
      <View style={styles.hero}>
        <Text style={styles.title} accessibilityRole="header">
          Encontre quem atende perto de você
        </Text>
        <Text style={text.lead}>
          Busque por serviço e bairro e combine o atendimento direto com quem você escolher.
        </Text>
        <Button
          label="Buscar profissionais"
          icon="search"
          onPress={() => {
            router.push(routes.search);
          }}
        />
      </View>
      {session.data ? (
        <SignedIn />
      ) : (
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
      )}
      <PromotionsSection />
    </Screen>
  );
}

/** Atalhos de quem tem conta; os negócios só aparecem para quem responde por algum. */
function SignedIn() {
  const router = useRouter();
  const { resource } = useResource('home-businesses', async () => {
    const page = await api.requestPage(
      `/me/businesses?limit=${String(PAGE_LIMIT_MAX)}`,
      managedBusinessSummarySchema,
    );
    return page.items;
  });
  const count = resource.status === 'ready' ? resource.data.length : 0;
  return (
    <Section title="Atalhos">
      <ListGroup>
        <ListRow
          title="Pedir orçamentos"
          detail="Vários profissionais de uma vez"
          icon="chatbubbles-outline"
          onPress={() => {
            router.push('/requests/new');
          }}
        />
        {count > 0 ? (
          <ListRow
            title="Meus negócios"
            detail={count === 1 ? '1 negócio' : `${String(count)} negócios`}
            icon="storefront-outline"
            onPress={() => {
              router.push(routes.business);
            }}
          />
        ) : null}
      </ListGroup>
    </Section>
  );
}

const styles = StyleSheet.create({
  hero: { gap: theme.space[3], paddingTop: theme.space[2] },
  title: {
    fontFamily: text.title.fontFamily,
    fontSize: theme.fontSize['3xl'].size,
    lineHeight: theme.fontSize['3xl'].lineHeight,
    color: theme.color.ink,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] },
});
