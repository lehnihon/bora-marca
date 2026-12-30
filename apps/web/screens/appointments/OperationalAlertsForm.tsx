'use client';

import { operationalAlertsSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import type { z } from 'zod';

import { CheckboxField, Form } from '../../components/form';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { DetailCard } from '../../components/Detail';

type Values = z.infer<typeof operationalAlertsSchema>;

export function OperationalAlertsForm(props: {
  readonly businessId: string;
  readonly enabled: boolean;
}) {
  const [store] = useState(() =>
    createBitStore<Values>({
      initialValues: { enabled: props.enabled },
      validation: { resolver: zodResolver(operationalAlertsSchema) },
    }),
  );

  async function save(values: Values) {
    try {
      await api.request(
        `/me/businesses/${props.businessId}/operational-alerts`,
        operationalAlertsSchema,
        { method: 'PUT', body: values },
      );
      return undefined;
    } catch (error) {
      return mapSubmitError(error, { fields: ['enabled'] });
    }
  }

  return (
    <Form
      store={store}
      onSubmit={save}
      successMessage="Avisos salvos"
      submitLabel="Salvar avisos"
      pendingLabel="Salvando…"
    >
      <DetailCard>
        <CheckboxField name="enabled" label="Receber os lembretes dos atendimentos da equipe" />
      </DetailCard>
    </Form>
  );
}
