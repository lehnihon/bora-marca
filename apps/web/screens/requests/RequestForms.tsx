'use client';

import { type ServiceRequest, serviceRequestSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import {
  DateField,
  Form,
  formMasks,
  MoneyField,
  RadioGroupField,
  TextareaField,
} from '../../components/form';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { PAYMENT_LABEL } from '../appointments/labels';
import {
  type AcceptFormValues,
  acceptFormSchema,
  disputeSchema,
  type QuoteFormValues,
  quoteFormSchema,
  reasonSchema,
  toCreateQuote,
} from './request-forms';

export const send = (
  requestId: string,
  path: string,
  body?: unknown,
  idempotencyKey?: string,
): Promise<ServiceRequest> =>
  api.request(`/service-requests/${requestId}/${path}`, serviceRequestSchema, {
    method: 'POST',
    ...(body === undefined ? {} : { body }),
    ...(idempotencyKey ? { idempotencyKey } : {}),
  });

interface Props {
  readonly requestId: string;
  readonly onDone: (request: ServiceRequest) => void;
}

async function submitting(
  run: () => Promise<ServiceRequest>,
  onDone: Props['onDone'],
  fields: readonly string[],
) {
  try {
    onDone(await run());
    return undefined;
  } catch (error) {
    return mapSubmitError(error, { fields });
  }
}

export function QuoteForm({
  requestId,
  onDone,
  revision,
  path,
}: Props & { readonly revision: boolean; readonly path?: string }) {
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
  const [attempts] = useState(() => new Map<string, string>());
  return (
    <Form
      store={store}
      onSubmit={(values) => {
        const body = toCreateQuote(values);
        const content = JSON.stringify(body);
        const key = attempts.get(content) ?? crypto.randomUUID();
        attempts.set(content, key);
        const post = () =>
          path
            ? api.request(path, serviceRequestSchema, {
                method: 'POST',
                body,
                idempotencyKey: key,
              })
            : send(requestId, 'quotes', body, key);
        return submitting(post, onDone, ['description', 'validUntil']);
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

export function AcceptForm({ requestId, onDone, quoteId }: Props & { readonly quoteId: string }) {
  const [store] = useState(() =>
    createBitStore<AcceptFormValues>({
      initialValues: { paymentMethod: '' },
      validation: { resolver: zodResolver(acceptFormSchema) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={(values) =>
        submitting(() => send(requestId, `quotes/${quoteId}/accept`, values), onDone, [
          'paymentMethod',
        ])
      }
      successMessage="Orçamento aceito"
      submitLabel="Aceitar orçamento"
      pendingLabel="Aceitando…"
    >
      <RadioGroupField
        name="paymentMethod"
        label="Como vai pagar"
        description="O pagamento é feito direto ao profissional, fora da Bora Marca."
        options={Object.entries(PAYMENT_LABEL).map(([value, label]) => ({ value, label }))}
      />
    </Form>
  );
}

const REASONS = {
  cancel: {
    field: 'Motivo do cancelamento',
    submit: 'Cancelar pedido',
    done: 'Pedido cancelado',
    schema: reasonSchema,
  },
  decline: {
    field: 'Motivo da recusa',
    submit: 'Recusar pedido',
    done: 'Pedido recusado',
    schema: reasonSchema,
  },
  dispute: {
    field: 'O que aconteceu',
    submit: 'Enviar contestação',
    done: 'Contestação enviada',
    schema: disputeSchema,
  },
};

export function ReasonForm({
  requestId,
  onDone,
  action,
}: Props & { readonly action: keyof typeof REASONS }) {
  const copy = REASONS[action];
  const [store] = useState(() =>
    createBitStore<{ reason: string }>({
      initialValues: { reason: '' },
      validation: { resolver: zodResolver(copy.schema) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={({ reason }) =>
        submitting(
          () =>
            action === 'dispute'
              ? send(requestId, 'dispute', { reason })
              : send(requestId, 'transitions', { action, reason }),
          onDone,
          ['reason'],
        )
      }
      successMessage={copy.done}
      submitLabel={copy.submit}
      danger={action !== 'dispute'}
      pendingLabel="Enviando…"
    >
      <TextareaField name="reason" label={copy.field} description="A outra parte vê este texto." />
    </Form>
  );
}
