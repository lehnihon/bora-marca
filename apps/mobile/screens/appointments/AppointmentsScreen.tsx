import { appointmentSchema } from '@bora-marca/contracts';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Text, View } from 'react-native';
import { z } from 'zod';

import { Button } from '../../components/Button';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { formatWhen, statusText } from '../../lib/appointments';
import { routes } from '../../lib/navigation';
import { text, theme } from '../../lib/theme';

export function AppointmentsScreen() {
  const router = useRouter();
  const { resource, reload } = useResource('appointments', () =>
    api.request('/me/appointments', z.array(appointmentSchema)),
  );
  // Voltar de um horário alterado mostra a situação atual.
  useFocusEffect(reload);
  const open = useCallback(
    (appointmentId: string) => {
      router.push({ pathname: '/appointments/[appointmentId]', params: { appointmentId } });
    },
    [router],
  );

  return (
    <Screen>
      <Heading title="Meus horários" />
      <ResourceView resource={resource} loading="Carregando seus horários…" onRetry={reload}>
        {(items) =>
          items.length === 0 ? (
            <View style={{ gap: theme.space[3] }}>
              <Notice tone="info" title="Você ainda não marcou nenhum horário" />
              <Button
                label="Buscar profissionais"
                onPress={() => {
                  router.push(routes.search);
                }}
              />
            </View>
          ) : (
            <View style={{ gap: theme.space[5] }}>
              {items.map((item) => (
                <View key={item.id} style={{ gap: theme.space[2] }}>
                  <Text style={text.heading} accessibilityRole="header">
                    {formatWhen(item.startsAt, item.timezone)}
                  </Text>
                  <Text style={text.body}>
                    {item.serviceName} ·{' '}
                    {item.role === 'provider' ? item.customerName : item.businessName}
                  </Text>
                  <Text style={text.small}>{statusText(item)}</Text>
                  <Button
                    label="Ver detalhes"
                    variant="secondary"
                    hint={`${item.serviceName}, ${formatWhen(item.startsAt, item.timezone)}`}
                    onPress={() => {
                      open(item.id);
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
