import { managedBusinessSummarySchema, PAGE_LIMIT_MAX } from '@bora-marca/contracts';
import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { Button } from '../components/Button';
import { Heading } from '../components/Heading';
import { Notice } from '../components/Notice';
import { ResourceView } from '../components/ResourceView';
import { Screen } from '../components/Screen';
import { useResource } from '../hooks/useResource';
import { api } from '../lib/api/client';
import { authClient } from '../lib/auth/client';
import { routes } from '../lib/navigation';
import { theme } from '../lib/theme';

export function BusinessScreen() {
  const router = useRouter();
  const session = authClient.useSession();
  return (
    <Screen>
      <Heading
        title="Seu negócio no Bora Marca"
        lead="Organize serviços, agenda e pedidos de orçamento em um só lugar. O essencial é gratuito, e o pagamento do atendimento continua direto entre você e o cliente."
      />
      {session.data ? (
        <ManagedBusinesses />
      ) : (
        <>
          <Notice tone="info" title="O cadastro de negócios ainda não está aberto">
            Crie sua conta pessoal agora. Quando o cadastro abrir, você poderá cadastrar seu negócio
            ou reivindicar um perfil existente usando essa mesma conta.
          </Notice>
          <Button
            label="Criar conta"
            onPress={() => {
              router.push(routes.signUp);
            }}
          />
        </>
      )}
    </Screen>
  );
}

/** Negócios em que a conta tem vínculo; sem nenhum, a tela mantém o aviso de cadastro. */
function ManagedBusinesses() {
  const router = useRouter();
  const { resource, reload } = useResource('managed-businesses', async () => {
    const page = await api.requestPage(
      `/me/businesses?limit=${String(PAGE_LIMIT_MAX)}`,
      managedBusinessSummarySchema,
    );
    return page.items;
  });
  return (
    <ResourceView resource={resource} loading="Carregando seus negócios…" onRetry={reload}>
      {(items) =>
        items.length === 0 ? (
          <Notice tone="info" title="O cadastro de negócios ainda não está aberto">
            Quando o cadastro abrir, você poderá cadastrar seu negócio ou reivindicar um perfil
            existente usando esta conta.
          </Notice>
        ) : (
          <View style={{ gap: theme.space[3] }}>
            {items.map((item) => (
              <Button
                key={item.id}
                label={`Agenda de ${item.name}`}
                hint="Horários marcados, por dia, semana ou mês"
                onPress={() => {
                  router.push({
                    pathname: '/agenda/[businessId]',
                    params: { businessId: item.id },
                  });
                }}
              />
            ))}
            {items.map((item) => (
              <Button
                key={`${item.id}-orders`}
                label={`Pedidos de ${item.name}`}
                variant="secondary"
                hint="Pedidos de produto recebidos"
                onPress={() => {
                  router.push({
                    pathname: '/business-orders/[businessId]',
                    params: { businessId: item.id },
                  });
                }}
              />
            ))}
            {items.map((item) => (
              <Button
                key={`${item.id}-opportunities`}
                label={`Oportunidades de ${item.name}`}
                variant="secondary"
                hint="Pedidos abertos de orçamento na sua categoria"
                onPress={() => {
                  router.push({
                    pathname: '/opportunities/[businessId]',
                    params: { businessId: item.id },
                  });
                }}
              />
            ))}
            {items.map((item) => (
              <Button
                key={`${item.id}-promotions`}
                label={`Promoções de ${item.name}`}
                variant="secondary"
                hint="Publicar, pausar e encerrar promoções"
                onPress={() => {
                  router.push({
                    pathname: '/manage-promotions/[businessId]',
                    params: { businessId: item.id },
                  });
                }}
              />
            ))}
          </View>
        )
      }
    </ResourceView>
  );
}
