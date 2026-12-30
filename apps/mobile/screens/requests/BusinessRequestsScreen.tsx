import { serviceRequestSchema } from '@bora-marca/contracts';
import { useFocusEffect } from 'expo-router';
import { Text, View } from 'react-native';
import { z } from 'zod';

import { StatusBadge } from '../../components/StatusBadge';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { formatShortDate, REQUEST_STATUS } from '../../lib/requests';
import { requestTone } from '../../lib/status-tones';
import { text, theme } from '../../lib/theme';
import { useRouter } from '../../lib/router';

/** Caixa de pedidos de orçamento recebidos pelo negócio. */
export function BusinessRequestsScreen({ businessId }: { readonly businessId: string }) {
  const router = useRouter();
  const { resource, reload } = useResource(`inbox:${businessId}`, () =>
    api.request(
      `/businesses/${encodeURIComponent(businessId)}/service-requests`,
      z.array(serviceRequestSchema),
    ),
  );
  useFocusEffect(reload);
  return (
    <Screen>
      <Heading back title="Pedidos de orçamento" />
      <ResourceView
        shape="cards"
        resource={resource}
        loading="Carregando os pedidos…"
        onRetry={reload}
      >
        {(items) =>
          items.length === 0 ? (
            <Notice tone="info" title="Nenhum pedido recebido ainda" />
          ) : (
            <View style={{ gap: theme.space[5] }}>
              {items.map((item) => (
                <Card key={item.id}>
                  <Text style={text.heading} accessibilityRole="header">
                    {item.categoryName} · {item.customerName}
                  </Text>
                  <StatusBadge
                    tone={requestTone(item.status)}
                    label={REQUEST_STATUS[item.status]}
                  />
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
            </View>
          )
        }
      </ResourceView>
    </Screen>
  );
}
