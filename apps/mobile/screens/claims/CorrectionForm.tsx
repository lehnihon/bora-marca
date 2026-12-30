import { profileRequestReceiptSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import { Form, RadioGroupField, TextareaField, TextField } from '../../components/form';
import { Notice } from '../../components/Notice';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { requestFormSchema, type RequestFormValues } from './claim-forms';
import { FormCard } from '../../components/FormCard';

const date = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'long',
  timeZone: 'America/Sao_Paulo',
});

export function CorrectionForm({
  slug,
  claimed = false,
}: {
  readonly slug: string;
  /** Negócio com responsável: só correção; a remoção é do próprio dono. */
  readonly claimed?: boolean;
}) {
  const [dueAt, setDueAt] = useState<string | null>(null);
  const [store] = useState(() =>
    createBitStore<RequestFormValues>({
      initialValues: { type: claimed ? 'correction' : '', contact: '', details: '' },
      validation: { resolver: zodResolver(requestFormSchema) },
    }),
  );
  if (dueAt) {
    return (
      <Notice tone="success" title="Pedido recebido">
        Respondemos até {date.format(new Date(dueAt))}, pelo contato que você informou.
      </Notice>
    );
  }
  return (
    <Form
      store={store}
      onSubmit={async (values) => {
        try {
          const receipt = await api.request(
            `/profiles/${slug}/requests`,
            profileRequestReceiptSchema,
            { method: 'POST', body: values },
          );
          setDueAt(receipt.dueAt);
          return undefined;
        } catch (error) {
          return mapSubmitError(error, { fields: ['type', 'contact', 'details'] });
        }
      }}
      submitLabel="Enviar pedido"
      pendingLabel="Enviando…"
    >
      <FormCard title="Seu pedido">
        {claimed ? null : (
          <RadioGroupField
            name="type"
            label="O que você pede"
            options={[
              { value: 'correction', label: 'Corrigir uma informação' },
              { value: 'public_source_opt_out', label: 'Remover o perfil' },
            ]}
          />
        )}
        <TextField name="contact" label="Seu e-mail ou telefone" />
        <TextareaField name="details" label="Detalhes" maxLength={1000} />
      </FormCard>
    </Form>
  );
}
