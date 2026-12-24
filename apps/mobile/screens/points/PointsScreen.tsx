import {
  managedBusinessSummarySchema,
  PAGE_LIMIT_MAX,
  type PointRule,
  type PointsSummary,
  pointsSummarySchema,
  type ProviderUnlock as Unlock,
  providerUnlocksSchema,
} from '@bora-marca/contracts';
import { Text, View } from 'react-native';

import { Section } from '../../components/Section';
import { Card } from '../../components/Card';
import { Heading } from '../../components/Heading';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { text, theme } from '../../lib/theme';
import { ProviderUnlock } from './ProviderUnlock';

const RULE: Record<PointRule, string> = {
  recurrence_completed: 'Voltou a contratar o mesmo profissional',
  review_published: 'Avaliação publicada',
  punctuality_confirmed: 'Atendimento iniciado no horário',
  profile_completed: 'Perfil do negócio completo',
  admin_adjustment: 'Ajuste da equipe',
  reversal: 'Estorno: a origem deixou de valer ou a equipe corrigiu',
};

const HOW = [
  'Voltar a contratar o mesmo profissional em até 90 dias: 20 pontos (até 5 por mês).',
  'Avaliar um atendimento concluído, com qualquer nota: 5 pontos (até 5 por mês).',
  'Profissional que inicia até 10 minutos após o horário: 10 pontos (até 20 por mês).',
  'Dono que completa o perfil (descrição, telefone, horários, área, logo e um item): 25 pontos.',
];

const day = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

async function loadPoints() {
  const [summary, unlocks] = await Promise.all([
    api.request('/me/points', pointsSummarySchema),
    api.request('/me/points/unlocks', providerUnlocksSchema),
  ]);
  // Os negócios só são necessários para ativar uma liberação disponível.
  const businesses = unlocks.some((item) => item.status === 'available')
    ? (
        await api.requestPage(
          `/me/businesses?limit=${String(PAGE_LIMIT_MAX)}`,
          managedBusinessSummarySchema,
        )
      ).items
    : [];
  return { summary, unlocks, businesses };
}

export function PointsScreen() {
  const { resource, reload } = useResource('points', loadPoints);
  return (
    <Screen>
      <ResourceView
        shape="points"
        resource={resource}
        loading="Carregando seus pontos…"
        onRetry={reload}
      >
        {(data) => <Points {...data} onActivated={reload} />}
      </ResourceView>
    </Screen>
  );
}

function Points({
  summary,
  unlocks,
  businesses,
  onActivated,
}: {
  readonly summary: PointsSummary;
  readonly unlocks: readonly Unlock[];
  readonly businesses: readonly { readonly id: string; readonly name: string }[];
  readonly onActivated: () => void;
}) {
  const { points, level, nextLevel, entries } = summary;
  return (
    <View style={{ gap: theme.space[5] }}>
      <Heading
        title="Pontos e nível"
        info="Pontos não valem dinheiro, não se transferem e não são trocados por serviços."
      />
      <Card>
        <Text style={text.heading}>
          {level.name} · {String(points)} pontos.
        </Text>
        <Text style={text.body}>
          {nextLevel
            ? `Faltam ${String(nextLevel.minimumPoints - points)} para o ${nextLevel.name}.`
            : 'Você está no último nível.'}
        </Text>
      </Card>
      {unlocks.map((unlock) => (
        <ProviderUnlock
          key={unlock.id}
          unlock={unlock}
          businesses={businesses}
          onActivated={onActivated}
        />
      ))}
      <Section title="Como ganhar">
        <Card>
          {HOW.map((item) => (
            <Text key={item} style={text.body}>
              {item}
            </Text>
          ))}
        </Card>
      </Section>
      <Section title="Extrato">
        {entries.length === 0 ? (
          <Text style={text.body}>Nenhum ponto ainda.</Text>
        ) : (
          <Card>
            {entries.map((entry) => (
              <View key={entry.id} accessible>
                <Text style={text.label}>
                  {entry.points > 0 ? '+' : ''}
                  {String(entry.points)} · {RULE[entry.rule]}
                </Text>
                <Text style={text.small}>{day.format(new Date(entry.createdAt))}</Text>
              </View>
            ))}
          </Card>
        )}
      </Section>
    </View>
  );
}
