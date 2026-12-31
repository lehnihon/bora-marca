import { managedBusinessSummarySchema, PAGE_LIMIT_MAX } from '@bora-marca/contracts';
import { Redirect, useFocusEffect } from 'expo-router';
import { View } from 'react-native';

import { Button } from '../../components/Button';
import { Heading } from '../../components/Heading';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { readDefaultBusiness } from '../../lib/default-business';
import { theme } from '../../lib/theme';
import { ProAccount, ProLevel } from './ProAccount';
import { useRouter } from '../../lib/router';

/** Entrada da conta de profissional: vai direto ao negócio padrão ou cadastra o primeiro. */
export function ProEntryScreen() {
  const { resource, reload } = useResource('pro-businesses', async () => {
    const path = `/me/businesses?limit=${String(PAGE_LIMIT_MAX)}`;
    const [{ items }, preferred] = await Promise.all([
      api.requestPage(path, managedBusinessSummarySchema),
      readDefaultBusiness(),
    ]);
    // O negócio escolhido por último; se ele saiu da conta, o primeiro.
    return (items.find((item) => item.id === preferred) ?? items[0])?.id ?? null;
  });
  // Voltar do cadastro ou da reivindicação já abre o negócio.
  useFocusEffect(reload);
  if (resource.status === 'ready' && resource.data) {
    return (
      <Redirect href={{ pathname: '/pro/[businessId]', params: { businessId: resource.data } }} />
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
        {() => <Start />}
      </ResourceView>
      <ProLevel />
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
