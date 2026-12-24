import { managedBusinessSummarySchema, PAGE_LIMIT_MAX } from '@bora-marca/contracts';
import { Redirect, useFocusEffect } from 'expo-router';
import { View } from 'react-native';

import { Button } from '../../components/Button';
import { Heading } from '../../components/Heading';
import { ListGroup } from '../../components/ListGroup';
import { ListRow } from '../../components/ListRow';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { theme } from '../../lib/theme';
import { ProAccount } from './ProAccount';
import { useRouter } from '../../lib/router';

/** Entrada da conta de profissional: vai ao negócio, escolhe entre vários ou cadastra o primeiro. */
export function ProEntryScreen() {
  const { resource, reload } = useResource('pro-businesses', async () => {
    const path = `/me/businesses?limit=${String(PAGE_LIMIT_MAX)}`;
    return (await api.requestPage(path, managedBusinessSummarySchema)).items;
  });
  // Voltar do cadastro ou da reivindicação já abre o negócio.
  useFocusEffect(reload);
  if (resource.status === 'ready' && resource.data.length === 1 && resource.data[0]) {
    return (
      <Redirect
        href={{ pathname: '/pro/[businessId]', params: { businessId: resource.data[0].id } }}
      />
    );
  }
  return (
    <Screen>
      <ResourceView
        shape="menu"
        resource={resource}
        loading="Carregando seu negócio…"
        onRetry={reload}
      >
        {(items) => (items.length === 0 ? <Start /> : <Choose items={items} />)}
      </ResourceView>
      <ProAccount />
    </Screen>
  );
}

function Start() {
  const router = useRouter();
  return (
    <View style={{ gap: theme.space[3] }}>
      <Heading
        title="Coloque seu negócio no Bora Marca"
        bell
        lead="Crie seu perfil ou assuma um que já está na lista. O essencial é gratuito."
      />
      <Button
        label="Criar meu perfil"
        onPress={() => {
          router.push('/create-business');
        }}
      />
      <Button
        label="Já estou na lista"
        variant="secondary"
        onPress={() => {
          router.push('/find-profile');
        }}
      />
    </View>
  );
}

function Choose({ items }: { readonly items: readonly { id: string; name: string }[] }) {
  const router = useRouter();
  return (
    <View style={{ gap: theme.space[3] }}>
      <Heading title="Seus negócios" bell />
      <ListGroup>
        {items.map((item) => (
          <ListRow
            key={item.id}
            title={item.name}
            icon="storefront-outline"
            accessibilityLabel={`Abrir ${item.name}`}
            onPress={() => {
              router.push({ pathname: '/pro/[businessId]', params: { businessId: item.id } });
            }}
          />
        ))}
      </ListGroup>
    </View>
  );
}
