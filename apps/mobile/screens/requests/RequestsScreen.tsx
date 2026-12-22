import { serviceRequestSchema } from '@bora-marca/contracts';
import { useFocusEffect, useRouter } from 'expo-router';
import { Text } from 'react-native';
import { z } from 'zod';

import { Heading } from '../../components/Heading';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { CreditStatus } from '../../components/CreditStatus';
import { EmptyState } from '../../components/EmptyState';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { StatusBadge } from '../../components/StatusBadge';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { formatShortDate, REQUEST_STATUS } from '../../lib/requests';
import { LAUNCH_CITY } from '../../lib/navigation';
import { requestTone } from '../../lib/status-tones';
import { text } from '../../lib/theme';

export function RequestsScreen() {
  const router = useRouter();
  const { resource, reload } = useResource('my-requests', () =>
    api.request('/me/service-requests', z.array(serviceRequestSchema)),
  );
  // Voltar de um pedido alterado mostra a situação atual.
  useFocusEffect(reload);
  return (
    <Screen>
      <Heading title="Propostas" city={LAUNCH_CITY} />
      <CreditStatus featured />
      <Text style={text.lead}>
        Um pedido seu vai para todos os profissionais da categoria que atendem a sua área. Eles
        respondem com o valor.
      </Text>
      <Button
        label="Pedir propostas"
        icon="add"
        onPress={() => {
          router.push('/requests/new');
        }}
      />
      <Text style={text.heading} accessibilityRole="header">
        Aguardando você
      </Text>
      <ResourceView resource={resource} loading="Carregando seus pedidos…" onRetry={reload}>
        {(all) => {
          const items = all.filter((item) => item.role === 'customer');
          return items.length === 0 ? (
            <EmptyState icon="chatbubbles-outline" title="Você ainda não pediu propostas">
              Os pedidos feitos pelo site aparecem aqui também.
            </EmptyState>
          ) : (
            <>
              {items.map((item) => (
                <Card key={item.id}>
                  <StatusBadge
                    tone={requestTone(item.status)}
                    label={REQUEST_STATUS[item.status]}
                  />
                  <Text style={text.heading} accessibilityRole="header">
                    {item.categoryName} · {item.businessName ?? 'vários negócios'}
                  </Text>
                  <Text style={text.small}>
                    Pedido em {formatShortDate(item.createdAt, item.timezone)}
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
                </Card>
              ))}
            </>
          );
        }}
      </ResourceView>
    </Screen>
  );
}
