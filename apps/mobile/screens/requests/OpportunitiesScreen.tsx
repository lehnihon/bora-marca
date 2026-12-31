import {
  leadPreferenceSchema,
  type ServiceRequest,
  serviceRequestSchema,
} from '@bora-marca/contracts';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';

import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { formatAmount, formatShortDate } from '../../lib/requests';
import { text, theme } from '../../lib/theme';
import { URGENCY } from './open-request-form';
import { QuoteForm } from './QuoteForm';
import { toast } from '../../lib/toast';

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
  const base = `/businesses/${encodeURIComponent(businessId)}`;

  async function run(work: () => Promise<void>) {
    try {
      await work();
    } catch (caught) {
      toast.error(describeApiError(caught));
    }
  }

  const decline = (item: ServiceRequest) =>
    run(async () => {
      await api.request(`${base}/opportunities/${item.id}/decline`, serviceRequestSchema, {
        method: 'POST',
      });
      setItems((current) => current.filter((other) => other.id !== item.id));
      toast.success('Convite dispensado');
    });

  const mute = (item: ServiceRequest) =>
    run(async () => {
      await api.request(`${base}/lead-preferences`, leadPreferenceSchema, {
        method: 'POST',
        body: { categorySlug: item.categorySlug, enabled: false },
      });
      toast.success(`Você não receberá novos pedidos de ${item.categoryName}`);
    });

  return (
    <View style={{ gap: theme.space[5] }}>
      {items.length === 0 ? (
        <Notice tone="info" title="Nenhum pedido aberto no momento" />
      ) : (
        items.map((item) => {
          const mine = item.quotes.find((quote) => quote.status === 'sent');
          return (
            <Card key={item.id}>
              <Text style={text.heading} accessibilityRole="header">
                {item.categoryName} · {item.district}
              </Text>
              <Text style={text.small}>
                {item.customerName} · {URGENCY[item.urgency]} · pedido em{' '}
                {formatShortDate(item.createdAt, item.timezone)}
              </Text>
              <Text style={text.body}>{item.description}</Text>
              {mine ? (
                <Text style={text.label}>Sua proposta: {formatAmount(mine.amountMinor)}</Text>
              ) : null}
              <Button
                label={mine ? 'Revisar proposta' : 'Enviar orçamento'}
                hint={open === item.id ? 'Fecha o formulário' : 'Abre o formulário'}
                onPress={() => {
                  setOpen(open === item.id ? null : item.id);
                }}
              />
              <View style={styles.secondary}>
                <View style={styles.half}>
                  <Button
                    label="Dispensar"
                    fill
                    variant="secondary"
                    hint={`Dispensa o pedido de ${item.categoryName}`}
                    onPress={() => decline(item)}
                  />
                </View>
                <View style={styles.half}>
                  <Button
                    label="Silenciar categoria"
                    fill
                    accessibilityLabel="Não receber desta categoria"
                    variant="secondary"
                    hint={item.categoryName}
                    onPress={() => mute(item)}
                  />
                </View>
              </View>
              {open === item.id ? (
                <QuoteForm
                  key={String(item.quotes.length)}
                  path={`${base}/opportunities/${item.id}/quotes`}
                  revision={Boolean(mine)}
                  onDone={(next) => {
                    setItems((current) =>
                      current.map((other) => (other.id === next.id ? next : other)),
                    );
                    setOpen(null);
                    toast.success('Orçamento enviado');
                  }}
                />
              ) : null}
            </Card>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  secondary: { flexDirection: 'row', gap: theme.space[2] },
  half: { flex: 1 },
});
