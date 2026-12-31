import { type ServiceRequest, serviceRequestSchema } from '@bora-marca/contracts';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Heading } from '../../components/Heading';
import { Icon } from '../../components/Icon';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { formatAmount } from '../../lib/requests';
import { text, theme } from '../../lib/theme';
import { OpportunitySheet, opportunityMeta, opportunityTitle, sentQuote } from './OpportunitySheet';
import { toast } from '../../lib/toast';
import { useSink } from '../../lib/motion';

export function OpportunitiesScreen({ businessId }: { readonly businessId: string }) {
  const { resource, reload } = useResource(businessId, () =>
    api.request(
      `/businesses/${encodeURIComponent(businessId)}/opportunities`,
      z.array(serviceRequestSchema),
    ),
  );
  return (
    <Screen>
      <Heading
        back
        title="Propostas"
        info="Pedidos abertos na sua categoria. O cliente escolhe uma proposta; você não vê as dos outros. O plano Profissional Plus recebe o convite 6 horas antes, sem mudar a ordem das propostas."
      />
      <ResourceView
        shape="cards"
        resource={resource}
        loading="Carregando oportunidades…"
        onRetry={reload}
      >
        {(items) => <Opportunities businessId={businessId} initial={items} />}
      </ResourceView>
    </Screen>
  );
}

function Opportunities({
  businessId,
  initial,
}: {
  readonly businessId: string;
  readonly initial: readonly ServiceRequest[];
}) {
  const [items, setItems] = useState(initial);
  const [open, setOpen] = useState<string | null>(null);
  const [dismissing, setDismissing] = useState<string | null>(null);
  const selected = items.find((item) => item.id === open);

  async function decline(item: ServiceRequest) {
    try {
      await api.request(
        `/businesses/${encodeURIComponent(businessId)}/opportunities/${item.id}/decline`,
        serviceRequestSchema,
        { method: 'POST' },
      );
      setItems((current) => current.filter((other) => other.id !== item.id));
      toast.success('Convite dispensado');
    } catch (caught) {
      toast.error(describeApiError(caught));
    }
  }

  const sink = useSink();
  return (
    <View style={{ gap: theme.space[3] }}>
      {items.length === 0 ? <Notice tone="info" title="Nenhum pedido aberto no momento" /> : null}
      {items.map((item) => {
        const mine = sentQuote(item);
        return (
          <Card key={item.id}>
            <View style={styles.top}>
              <Pressable
                style={({ pressed }) => [styles.content, pressed ? sink : null]}
                accessibilityRole="button"
                accessibilityLabel={`${opportunityTitle(item)}. ${item.description}`}
                accessibilityHint={mine ? 'Abre para revisar sua proposta' : 'Abre para responder'}
                onPress={() => {
                  setOpen(item.id);
                }}
              >
                <Text style={text.heading}>{opportunityTitle(item)}</Text>
                <Text style={text.small}>{opportunityMeta(item)}</Text>
                <Text style={text.body} numberOfLines={3}>
                  {item.description}
                </Text>
                <View style={styles.cta}>
                  <Text style={styles.ctaText}>
                    {mine ? `Sua proposta: ${formatAmount(mine.amountMinor)}` : 'Responder'}
                  </Text>
                  <Icon name="chevron-forward" size={18} color={theme.color.brandPrimary} />
                </View>
              </Pressable>
              <Pressable
                style={styles.dismiss}
                accessibilityRole="button"
                accessibilityLabel={`Dispensar pedido de ${opportunityTitle(item)}`}
                onPress={() => {
                  setDismissing(item.id);
                }}
              >
                <Icon name="close" size={20} color={theme.color.error} />
              </Pressable>
            </View>
            {dismissing === item.id ? (
              <View style={styles.confirm}>
                <Text style={text.label}>Dispensar este pedido?</Text>
                <View style={styles.row}>
                  <Button
                    label="Dispensar"
                    variant="danger"
                    compact
                    onPress={() => decline(item)}
                  />
                  <Button
                    label="Manter"
                    variant="secondary"
                    compact
                    onPress={() => {
                      setDismissing(null);
                    }}
                  />
                </View>
              </View>
            ) : null}
          </Card>
        );
      })}
      {selected ? (
        <OpportunitySheet
          businessId={businessId}
          item={selected}
          onClose={() => {
            setOpen(null);
          }}
          onSent={(next) => {
            setItems((current) => current.map((other) => (other.id === next.id ? next : other)));
            setOpen(null);
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.space[2] },
  content: { flex: 1, gap: theme.space[1] },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[1],
    marginTop: theme.space[1],
  },
  ctaText: { ...text.label, color: theme.color.brandPrimary },
  dismiss: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirm: { gap: theme.space[2] },
  row: { flexDirection: 'row', gap: theme.space[2] },
});
