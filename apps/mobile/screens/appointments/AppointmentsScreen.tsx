import { appointmentSchema } from '@bora-marca/contracts';
import { useFocusEffect, useRouter } from 'expo-router';
import { type ReactNode, useCallback } from 'react';
import { Text } from 'react-native';
import { z } from 'zod';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { Heading } from '../../components/Heading';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { StatusBadge } from '../../components/StatusBadge';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { formatWhen, statusText } from '../../lib/appointments';
import { routes } from '../../lib/navigation';
import { appointmentTone } from '../../lib/status-tones';
import { text, theme } from '../../lib/theme';

export function AppointmentsScreen({ top }: { readonly top?: ReactNode }) {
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
      {top}
      <Heading title="Meus horários" />
      <ResourceView resource={resource} loading="Carregando seus horários…" onRetry={reload}>
        {(items) =>
          items.length === 0 ? (
            <EmptyState
              icon="calendar-outline"
              title="Você ainda não marcou nenhum horário"
              action={
                <Button
                  label="Buscar profissionais"
                  compact
                  icon="search"
                  onPress={() => {
                    router.push(routes.search);
                  }}
                />
              }
            />
          ) : (
            <>
              {items.map((item) => (
                <Card key={item.id}>
                  <StatusBadge tone={appointmentTone(item.status)} label={statusText(item)} />
                  <Text style={text.heading} accessibilityRole="header">
                    {formatWhen(item.startsAt, item.timezone)}
                  </Text>
                  <Text style={[text.body, { color: theme.color.inkSecondary }]}>
                    {item.serviceName} ·{' '}
                    {item.role === 'provider' ? item.customerName : item.businessName}
                  </Text>
                  <Button
                    label="Ver detalhes"
                    variant="secondary"
                    hint={`${item.serviceName}, ${formatWhen(item.startsAt, item.timezone)}`}
                    onPress={() => {
                      open(item.id);
                    }}
                  />
                </Card>
              ))}
            </>
          )
        }
      </ResourceView>
    </Screen>
  );
}
