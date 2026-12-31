import { PROMOTION_ACTIVE_LIMIT, type Promotion, promotionSchema } from '@bora-marca/contracts';
import { useFocusEffect } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { CreditStatus } from '../../components/CreditStatus';
import { EmptyState } from '../../components/EmptyState';
import { Fab } from '../../components/Fab';
import { Heading } from '../../components/Heading';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { StatusBadge, type BadgeTone } from '../../components/StatusBadge';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { useRouter } from '../../lib/router';
import { text, theme } from '../../lib/theme';
import { toast } from '../../lib/toast';

const STATUS: Record<Promotion['status'], readonly [string, BadgeTone]> = {
  active: ['No ar', 'success'],
  paused: ['Pausada', 'warning'],
  ended: ['Encerrada', 'neutral'],
  expired: ['Expirada', 'neutral'],
  removed: ['Removida pela moderação', 'error'],
};
const day = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'America/Sao_Paulo' });

/** Promoções do negócio: a lista com pausar, retomar e encerrar; publicar fica em outra tela. */
export function ManagePromotionsScreen({
  businessId,
  tab = false,
}: {
  readonly businessId: string;
  /** Aberta como aba: título com o sino, sem voltar. */
  readonly tab?: boolean;
}) {
  const router = useRouter();
  const { resource, reload } = useResource(`promotions-${businessId}`, () =>
    api.request(
      `/businesses/${encodeURIComponent(businessId)}/promotions`,
      z.array(promotionSchema),
    ),
  );
  // Voltar da publicação mostra a promoção nova.
  useFocusEffect(reload);

  async function act(item: Promotion, action: 'pause' | 'resume' | 'end') {
    try {
      await api.request(
        `/businesses/${businessId}/promotions/${item.id}/transitions`,
        promotionSchema,
        { method: 'POST', body: { action } },
      );
      toast.success('Promoção atualizada');
      reload();
    } catch (error) {
      toast.error(
        mapSubmitError(error, { fields: [] }).summary[0] ?? 'Não foi possível atualizar.',
      );
    }
  }

  return (
    <Screen
      floating={
        <Fab
          label="Nova promoção"
          onPress={() => {
            router.push({ pathname: '/promotion-new/[businessId]', params: { businessId } });
          }}
        />
      }
    >
      <Heading
        back={!tab}
        bell={tab}
        title="Promoções"
        info={`Aparecem na página inicial, sem aprovação prévia e sem aviso por push. Até ${String(PROMOTION_ACTIVE_LIMIT)} no ar por negócio. Pausar, encerrar ou deixar vencer não devolve o crédito.`}
      />
      <CreditStatus featured caption="créditos para publicar e pedir propostas" />
      <ResourceView
        shape="cards"
        resource={resource}
        loading="Carregando as promoções…"
        onRetry={reload}
      >
        {(items) =>
          items.length === 0 ? (
            <EmptyState icon="megaphone-outline" title="Nenhuma promoção ainda">
              Toque no botão de adicionar para publicar a primeira.
            </EmptyState>
          ) : (
            <View style={{ gap: theme.space[4] }}>
              {items.map((item) => (
                <Card key={item.id}>
                  <StatusBadge tone={STATUS[item.status][1]} label={STATUS[item.status][0]} />
                  <Text style={text.heading} accessibilityRole="header">
                    {item.title}
                  </Text>
                  <Text style={text.small}>
                    {item.categoryName} · até {day.format(new Date(item.endsAt))}
                  </Text>
                  {item.removalReason ? (
                    <Text style={text.small}>Motivo: {item.removalReason}</Text>
                  ) : null}
                  {item.status === 'active' || item.canResume ? (
                    <View style={styles.actions}>
                      {item.status === 'active' ? (
                        <View style={styles.half}>
                          <Button
                            label="Pausar"
                            variant="secondary"
                            hint={item.title}
                            onPress={() => act(item, 'pause')}
                          />
                        </View>
                      ) : null}
                      {item.canResume ? (
                        <View style={styles.half}>
                          <Button
                            label="Retomar"
                            variant="secondary"
                            hint={item.title}
                            onPress={() => act(item, 'resume')}
                          />
                        </View>
                      ) : null}
                      <View style={styles.half}>
                        <Button
                          label="Encerrar"
                          variant="danger"
                          hint={item.title}
                          onPress={() => act(item, 'end')}
                        />
                      </View>
                    </View>
                  ) : null}
                </Card>
              ))}
            </View>
          )
        }
      </ResourceView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: theme.space[2] },
  half: { flex: 1 },
});
