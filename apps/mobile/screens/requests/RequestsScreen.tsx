import { serviceRequestSchema } from '@bora-marca/contracts';
import { useFocusEffect, useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { z } from 'zod';

import { Button } from '../../components/Button';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { formatShortDate, REQUEST_STATUS } from '../../lib/requests';
import { text, theme } from '../../lib/theme';

export function RequestsScreen() {
  const router = useRouter();
  const { resource, reload } = useResource('my-requests', () =>
    api.request('/me/service-requests', z.array(serviceRequestSchema)),
  );
  // Voltar de um pedido alterado mostra a situação atual.
  useFocusEffect(reload);
  return (
    <Screen>
      <Heading title="Meus pedidos de orçamento" />
      <Button
        label="Pedir orçamentos a vários profissionais"
        onPress={() => {
          router.push('/requests/new');
        }}
      />
      <ResourceView resource={resource} loading="Carregando seus pedidos…" onRetry={reload}>
        {(items) =>
          items.length === 0 ? (
            <Notice tone="info" title="Você ainda não pediu nenhum orçamento">
              Os pedidos feitos pelo site aparecem aqui também.
            </Notice>
          ) : (
            <View style={{ gap: theme.space[5] }}>
              {items.map((item) => (
                <View key={item.id} style={{ gap: theme.space[2] }}>
                  <Text style={text.heading} accessibilityRole="header">
                    {item.categoryName} · {item.businessName ?? 'vários negócios'}
                  </Text>
                  <Text style={text.small}>
                    {REQUEST_STATUS[item.status]} · pedido em{' '}
                    {formatShortDate(item.createdAt, item.timezone)}
                  </Text>
                  <Button
                    label="Ver pedido"
                    variant="secondary"
                    hint={`${item.categoryName}, ${REQUEST_STATUS[item.status]}`}
                    onPress={() => {
                      router.push({
                        pathname: '/requests/[requestId]',
                        params: { requestId: item.id },
                      });
                    }}
                  />
                </View>
              ))}
            </View>
          )
        }
      </ResourceView>
    </Screen>
  );
}
