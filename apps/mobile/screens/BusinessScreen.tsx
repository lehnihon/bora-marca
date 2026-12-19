import { managedBusinessSummarySchema, PAGE_LIMIT_MAX } from '@bora-marca/contracts';
import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { Heading } from '../components/Heading';
import { ListGroup } from '../components/ListGroup';
import { ListRow } from '../components/ListRow';
import { Notice } from '../components/Notice';
import { ResourceView } from '../components/ResourceView';
import { Screen } from '../components/Screen';
import { useResource } from '../hooks/useResource';
import { api } from '../lib/api/client';
import { authClient } from '../lib/auth/client';
import { routes } from '../lib/navigation';
import { text, theme } from '../lib/theme';

const ACTIONS = [
  ['Gerenciar', 'Perfil e catálogo', 'create-outline', '/manage/[businessId]'],
  ['Agenda de', 'Agenda', 'calendar-outline', '/agenda/[businessId]'],
  ['Pedidos de', 'Pedidos de produto', 'bag-handle-outline', '/business-orders/[businessId]'],
  ['Oportunidades de', 'Oportunidades', 'flash-outline', '/opportunities/[businessId]'],
  ['Promoções de', 'Promoções', 'pricetag-outline', '/manage-promotions/[businessId]'],
] as const;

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
          <View style={{ gap: theme.space[6] }}>
            {items.map((item) => (
              <View key={item.id} style={{ gap: theme.space[3] }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space[3] }}>
                  <Avatar name={item.name} size={44} />
                  <Text style={[text.heading, { flex: 1 }]} accessibilityRole="header">
                    {item.name}
                  </Text>
                </View>
                <ListGroup>
                  {ACTIONS.map(([action, title, icon, pathname]) => (
                    <ListRow
                      key={pathname}
                      title={title}
                      icon={icon}
                      accessibilityLabel={`${action} ${item.name}`}
                      onPress={() => {
                        router.push({ pathname, params: { businessId: item.id } });
                      }}
                    />
                  ))}
                </ListGroup>
              </View>
            ))}
          </View>
        )
      }
    </ResourceView>
  );
}
