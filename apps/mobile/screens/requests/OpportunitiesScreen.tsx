import {
  leadPreferenceSchema,
  type ServiceRequest,
  serviceRequestSchema,
} from '@bora-marca/contracts';
import { useState } from 'react';
import { Text, View } from 'react-native';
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

export function OpportunitiesScreen({
  businessId,
  bell = false,
}: {
  readonly businessId: string;
  /** Aberta como aba: o sino fica ao lado do título. */
  readonly bell?: boolean;
}) {
  const { resource, reload } = useResource(businessId, () =>
    api.request(
      `/businesses/${encodeURIComponent(businessId)}/opportunities`,
      z.array(serviceRequestSchema),
    ),
  );
  return (
    <Screen>
      <Heading
        title="Oportunidades"
        bell={bell}
        info="Pedidos abertos na sua categoria. O cliente escolhe uma proposta; você não vê as dos outros. O plano Profissional Plus recebe o convite 6 horas antes, sem mudar a ordem das propostas."
      />
      <ResourceView resource={resource} loading="Carregando oportunidades…" onRetry={reload}>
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
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const base = `/businesses/${encodeURIComponent(businessId)}`;

  async function run(work: () => Promise<void>) {
    setError(null);
    setStatus(null);
    try {
      await work();
    } catch (caught) {
      setError(describeApiError(caught));
    }
  }

  const decline = (item: ServiceRequest) =>
    run(async () => {
      await api.request(`${base}/opportunities/${item.id}/decline`, serviceRequestSchema, {
        method: 'POST',
      });
      setItems((current) => current.filter((other) => other.id !== item.id));
      setStatus('Convite dispensado.');
    });

  const mute = (item: ServiceRequest) =>
    run(async () => {
      await api.request(`${base}/lead-preferences`, leadPreferenceSchema, {
        method: 'POST',
        body: { categorySlug: item.categorySlug, enabled: false },
      });
      setStatus(`Você não receberá novos pedidos de ${item.categoryName}.`);
    });

  return (
    <View style={{ gap: theme.space[5] }}>
      {status ? <Notice tone="success" live="polite" title={status} /> : null}
      {error ? <Notice tone="error" live="assertive" title={error} /> : null}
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
              <Button
                label="Dispensar"
                variant="secondary"
                hint={`Dispensa o pedido de ${item.categoryName}`}
                onPress={() => void decline(item)}
              />
              <Button
                label="Não receber desta categoria"
                variant="text"
                hint={item.categoryName}
                onPress={() => void mute(item)}
              />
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
                    setStatus('Orçamento enviado.');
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
