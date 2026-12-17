import {
  leadPreferenceSchema,
  type ServiceRequest,
  serviceRequestSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import * as Crypto from 'expo-crypto';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { z } from 'zod';

import { Button } from '../../components/Button';
import { DateField, Form, formMasks, MoneyField, TextareaField } from '../../components/form';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { formatAmount, formatShortDate } from '../../lib/requests';
import { text, theme } from '../../lib/theme';
import { URGENCY } from './open-request-form';
import { type QuoteFormValues, quoteFormSchema, toCreateQuote } from './quote-form';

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
        title="Oportunidades"
        lead="Pedidos abertos na sua categoria. O cliente escolhe uma proposta; você não vê as dos outros. O plano Profissional Plus recebe o convite 6 horas antes, sem mudar a ordem das propostas."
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
            <View key={item.id} style={{ gap: theme.space[2] }}>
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
                variant="secondary"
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
            </View>
          );
        })
      )}
    </View>
  );
}

function QuoteForm({
  path,
  revision,
  onDone,
}: {
  readonly path: string;
  readonly revision: boolean;
  readonly onDone: (request: ServiceRequest) => void;
}) {
  const [store] = useState(() =>
    createBitStore<QuoteFormValues>({
      initialValues: {
        amount: undefined as unknown as number,
        description: '',
        conditions: '',
        travelTerms: '',
        validUntil: '',
      },
      fields: { amount: { mask: formMasks.money }, validUntil: { mask: formMasks.date } },
      validation: { resolver: zodResolver(quoteFormSchema) },
    }),
  );
  // Uma chave por conteúdo: repetir o envio não duplica a proposta.
  const [attempts] = useState(() => new Map<string, string>());
  return (
    <Form
      store={store}
      onSubmit={async (values) => {
        const body = toCreateQuote(values);
        const content = JSON.stringify(body);
        const key = attempts.get(content) ?? Crypto.randomUUID();
        attempts.set(content, key);
        try {
          onDone(
            await api.request(path, serviceRequestSchema, {
              method: 'POST',
              body,
              idempotencyKey: key,
            }),
          );
          return undefined;
        } catch (error) {
          return mapSubmitError(error, { fields: ['description', 'validUntil'] });
        }
      }}
      submitLabel={revision ? 'Enviar nova versão' : 'Enviar orçamento'}
      pendingLabel="Enviando…"
    >
      <MoneyField name="amount" label="Valor total" />
      <TextareaField name="description" label="O que está incluído" maxLength={1000} />
      <TextareaField name="conditions" label="Condições" optional maxLength={600} />
      <TextareaField name="travelTerms" label="Deslocamento" optional maxLength={300} />
      <DateField name="validUntil" label="Proposta válida até" />
    </Form>
  );
}
