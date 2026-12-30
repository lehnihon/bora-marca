import {
  type AccountType,
  managedBusinessSummarySchema,
  meResponseSchema,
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
import { LevelBadge } from '../../components/LevelBadge';
import { LevelMark } from '../../components/Medal';
import { Heading } from '../../components/Heading';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { text, theme } from '../../lib/theme';
import { HOW_TO_EARN, PERKS } from './perks';
import { ProviderUnlock } from './ProviderUnlock';
import { BackButton } from '../../components/BackBar';

const RULE: Record<PointRule, string> = {
  recurrence_completed: 'Voltou a contratar o mesmo profissional',
  review_published: 'Avaliação publicada',
  punctuality_confirmed: 'Atendimento iniciado no horário',
  profile_completed: 'Perfil do negócio completo',
  admin_adjustment: 'Ajuste da equipe',
  reversal: 'Estorno: a origem deixou de valer ou a equipe corrigiu',
};

const day = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

async function loadPoints() {
  const [me, summary, unlocks] = await Promise.all([
    api.request('/me', meResponseSchema),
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
  return { accountType: me.accountType, summary, unlocks, businesses };
}

export function PointsScreen() {
  const { resource, reload } = useResource('points', loadPoints);
  return (
    <Screen>
      {resource.status === 'ready' ? null : <BackButton />}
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
  accountType,
  summary,
  unlocks,
  businesses,
  onActivated,
}: {
  readonly accountType: AccountType;
  readonly summary: PointsSummary;
  readonly unlocks: readonly Unlock[];
  readonly businesses: readonly { readonly id: string; readonly name: string }[];
  readonly onActivated: () => void;
}) {
  const { level, levels, entries } = summary;
  return (
    <View style={{ gap: theme.space[5] }}>
      <Heading
        back
        title="Pontos e nível"
        info="Pontos não valem dinheiro, não se transferem e não são trocados por serviços."
      />
      <LevelBadge summary={summary} />
      {(accountType === 'professional' ? unlocks : []).map((unlock) => (
        <ProviderUnlock
          key={unlock.id}
          unlock={unlock}
          businesses={businesses}
          onActivated={onActivated}
        />
      ))}
      <Section title="O que cada nível dá">
        <Card>
          {levels.map((item) => (
            <View key={item.order} accessible style={{ flexDirection: 'row', gap: theme.space[3] }}>
              <LevelMark order={item.order} size={40} />
              <View style={{ flex: 1 }}>
                <Text style={text.label}>
                  {item.name}
                  {item.order === level.order ? ' · seu nível' : ''}
                </Text>
                <Text style={text.small}>
                  A partir de {item.minimumPoints} pontos. {PERKS[accountType][item.order - 1]}
                </Text>
              </View>
            </View>
          ))}
        </Card>
      </Section>
      <Section title="Como ganhar">
        <Card>
          {HOW_TO_EARN[accountType].map((item) => (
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
