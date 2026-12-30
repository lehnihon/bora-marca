import { type ServiceRequest, serviceRequestSchema } from '@bora-marca/contracts';
import { useFocusEffect } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { z } from 'zod';

import { Heading } from '../../components/Heading';
import { CreditStatus } from '../../components/CreditStatus';
import { EmptyState } from '../../components/EmptyState';
import { Icon } from '../../components/Icon';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { Segmented } from '../../components/Segmented';
import { StatusBadge } from '../../components/StatusBadge';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { formatShortDate, REQUEST_STATUS } from '../../lib/requests';
import { requestTone } from '../../lib/status-tones';
import { text, theme } from '../../lib/theme';
import { useRouter } from '../../lib/router';

const GROUPS = {
  open: {
    label: 'Abertas',
    empty: 'Nenhum pedido aberto.',
    statuses: ['submitted', 'viewed', 'quoted'],
  },
  ongoing: {
    label: 'Em andamento',
    empty: 'Nenhum serviço em andamento.',
    statuses: ['accepted', 'in_progress'],
  },
  closed: {
    label: 'Encerradas',
    empty: 'Nenhum pedido encerrado.',
    statuses: ['completed', 'declined', 'cancelled', 'expired'],
  },
} as const;
type Group = keyof typeof GROUPS;

/** Quantos negócios mandaram proposta que ainda vale ou foi aceita. */
function received(item: ServiceRequest) {
  const count = item.quotes.filter(
    (quote) => quote.status === 'sent' || quote.status === 'accepted',
  ).length;
  if (count === 0) return 'Nenhuma proposta ainda';
  return count === 1 ? '1 proposta' : `${String(count)} propostas`;
}

export function RequestsScreen() {
  const router = useRouter();
  const { resource, reload } = useResource('my-requests', () =>
    api.request('/me/service-requests', z.array(serviceRequestSchema)),
  );
  // Voltar de um pedido alterado mostra a situação atual.
  useFocusEffect(reload);
  const [group, setGroup] = useState<Group>('open');
  return (
    <Screen
      floating={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pedir propostas"
          style={styles.ask}
          onPress={() => {
            router.push('/requests/new');
          }}
        >
          <Icon name="add" size={30} color={theme.color.inverse} />
        </Pressable>
      }
    >
      <Heading
        title="Propostas"
        info="Um pedido seu vai para todos os profissionais da categoria que atendem a sua área. Eles respondem com o valor."
        bell
      />
      <CreditStatus featured />
      <ResourceView
        shape="cards"
        resource={resource}
        loading="Carregando seus pedidos…"
        onRetry={reload}
      >
        {(all) => {
          const mine = all.filter((item) => item.role === 'customer');
          if (mine.length === 0) {
            return (
              <EmptyState icon="chatbubbles-outline" title="Você ainda não pediu propostas">
                Os pedidos feitos pelo site aparecem aqui também.
              </EmptyState>
            );
          }
          const items = mine.filter((item) =>
            (GROUPS[group].statuses as readonly string[]).includes(item.status),
          );
          return (
            <>
              <Segmented
                label="Pedidos"
                options={(Object.keys(GROUPS) as Group[]).map((value) => ({
                  value,
                  label: GROUPS[value].label,
                }))}
                value={group}
                onChange={setGroup}
              />
              {items.length === 0 ? <Text style={text.small}>{GROUPS[group].empty}</Text> : null}
              {items.map((item) => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Ver pedido: ${item.categoryName}, ${REQUEST_STATUS[item.status]}, ${received(item)}`}
                  style={styles.card}
                  onPress={() => {
                    router.push({
                      pathname: '/requests/[requestId]',
                      params: { requestId: item.id },
                    });
                  }}
                >
                  <StatusBadge
                    tone={requestTone(item.status)}
                    label={REQUEST_STATUS[item.status]}
                  />
                  <Text style={text.heading}>
                    {item.categoryName} · {item.businessName ?? 'vários negócios'}
                  </Text>
                  <Text style={text.small}>
                    Pedido em {formatShortDate(item.createdAt, item.timezone)} · {received(item)}
                  </Text>
                </Pressable>
              ))}
            </>
          );
        }}
      </ResourceView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: theme.space[2],
    padding: theme.space[4],
    borderWidth: 1,
    borderColor: theme.color.borderSubtle,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.color.raised,
  },
  ask: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.color.action,
    elevation: 4,
    shadowColor: theme.color.ink,
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
});
