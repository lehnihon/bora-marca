import { type ServiceRequest, serviceRequestSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import * as Crypto from 'expo-crypto';
import { useState } from 'react';

import { DateField, Form, formMasks, MoneyField, TextareaField } from '../../components/form';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { type QuoteFormValues, quoteFormSchema, toCreateQuote } from './quote-form';

export function QuoteForm({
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
      successMessage="Orçamento enviado"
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
