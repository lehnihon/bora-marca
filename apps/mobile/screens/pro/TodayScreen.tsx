import {
  agendaSchema,
  bookingSettingsSchema,
  orderSchema,
  serviceRequestSchema,
} from '@bora-marca/contracts';
import { useFocusEffect } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';

import { BrandHero } from '../../components/BrandHero';
import { BrandRow } from '../../components/BrandRow';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Heading } from '../../components/Heading';
import { PushPrompt } from '../../components/PushPrompt';
import { RecentAlerts } from '../../components/RecentAlerts';
import { ListGroup } from '../../components/ListGroup';
import { ListRow } from '../../components/ListRow';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { BookingReadiness } from '../business/BookingReadiness';
import { todayIn } from '../../lib/agenda-range';
import { api } from '../../lib/api/client';
import { formatDay, formatTime, statusText } from '../../lib/appointments';
import { text, theme } from '../../lib/theme';
import { ProBar } from './ProBar';
import { todaySummary } from './today';
import { useRouter } from '../../lib/router';

/** Resumo do dia: próximo atendimento, o que espera resposta e o restante da agenda. */
export function TodayScreen({
  businessId,
  now,
}: {
  readonly businessId: string;
  readonly now?: Date;
}) {
  const router = useRouter();
  const base = `/businesses/${encodeURIComponent(businessId)}`;
  const { resource, reload } = useResource(`today:${businessId}`, async () => {
    const date = todayIn('America/Sao_Paulo');
    const [agenda, requests, orders, missing] = await Promise.all([
      api.request(`/me${base}/agenda?from=${date}&days=1`, agendaSchema),
      api.request(`${base}/opportunities`, z.array(serviceRequestSchema)).catch(() => []),
      api.request(`${base}/orders`, z.array(orderSchema)).catch(() => []),
      api
        .request(`${base}/availability/settings`, bookingSettingsSchema)
        .then((settings) => settings.missing)
        .catch(() => []),
    ]);
    return { agenda, requests, orders, missing };
  });
  useFocusEffect(reload);
  return (
    <Screen>
      <BrandHero>
        <BrandRow />
        {resource.status === 'ready' ? (
          <ProBar name={resource.data.agenda.businessName} inverse />
        ) : null}
      </BrandHero>
      <ResourceView shape="today" resource={resource} loading="Carregando o dia…" onRetry={reload}>
        {({ agenda, requests, orders, missing }) => {
          const { total, next, later, toConfirm } = todaySummary(agenda, orders, now ?? new Date());
          const counts = [
            ['Horários hoje', total, `/pro/${businessId}/agenda`],
            ['Para responder', requests.length, `/pro/${businessId}/proposals`],
            ['Pedidos a confirmar', toConfirm, `/business-orders/${businessId}`],
          ] as const;
          return (
            <View style={{ gap: theme.space[5] }}>
              <Heading
                title="Hoje"
                lead={formatDay((now ?? new Date()).toISOString(), agenda.timezone)}
              />
              <BookingReadiness businessId={businessId} missing={missing} />
              <RecentAlerts />
              <PushPrompt reason="Avisamos quando chegar um pedido de orçamento ou um novo horário." />
              {next ? (
                <Card>
                  <Text style={text.small}>Próximo atendimento</Text>
                  <Text style={text.title}>{formatTime(next.startsAt, next.timezone)}</Text>
                  <Text style={text.body}>
                    {[next.customerName, next.itemName, statusText(next)]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                  <Button
                    label="Abrir atendimento"
                    onPress={() => {
                      router.push({
                        pathname: '/appointments/[appointmentId]',
                        params: { appointmentId: next.id },
                      });
                    }}
                  />
                </Card>
              ) : (
                <Text style={text.body}>
                  {total === 0
                    ? 'Nenhum horário marcado para hoje.'
                    : 'Os horários de hoje acabaram.'}
                </Text>
              )}
              <View style={styles.counts}>
                {counts.map(([label, value, href]) => (
                  <Pressable
                    key={label}
                    accessibilityRole="button"
                    accessibilityLabel={`${label}: ${String(value)}`}
                    style={styles.count}
                    onPress={() => {
                      router.push(href);
                    }}
                  >
                    <Text style={text.heading}>{value}</Text>
                    <Text style={[text.small, styles.center]}>{label}</Text>
                  </Pressable>
                ))}
              </View>
              <Button
                label="Ajustar horários"
                variant="secondary"
                onPress={() => {
                  router.push({ pathname: '/hours/[businessId]', params: { businessId } });
                }}
              />
              {requests.length > 0 ? (
                <Button
                  label="Responder pedidos de propostas"
                  variant="secondary"
                  onPress={() => {
                    router.push(`/pro/${businessId}/proposals`);
                  }}
                />
              ) : null}
              {later.length > 0 ? (
                <ListGroup>
                  {later.map((item) => (
                    <ListRow
                      key={item.id}
                      title={`${formatTime(item.startsAt, item.timezone)} · ${item.customerName ?? item.itemName}`}
                      icon="time-outline"
                      onPress={() => {
                        router.push({
                          pathname: '/appointments/[appointmentId]',
                          params: { appointmentId: item.id },
                        });
                      }}
                    />
                  ))}
                </ListGroup>
              ) : null}
            </View>
          );
        }}
      </ResourceView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  counts: { flexDirection: 'row', gap: theme.space[2] },
  count: {
    flex: 1,
    alignItems: 'center',
    padding: theme.space[3],
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.color.borderSubtle,
    backgroundColor: theme.color.raised,
  },
  center: { textAlign: 'center' },
});
