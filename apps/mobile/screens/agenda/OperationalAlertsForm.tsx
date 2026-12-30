import { operationalAlertsSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import type { z } from 'zod';

import { CheckboxField, Form } from '../../components/form';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { Card } from '../../components/Card';

type Values = z.infer<typeof operationalAlertsSchema>;

/** Só aparece para quem a API permite escolher (`operationalAlerts` diferente de `null`). */
export function OperationalAlertsForm({
  businessId,
  enabled,
}: {
  readonly businessId: string;
  readonly enabled: boolean;
}) {
  const [store] = useState(() =>
    createBitStore<Values>({
      initialValues: { enabled },
      validation: { resolver: zodResolver(operationalAlertsSchema) },
    }),
  );
  return (
    <Card>
      <Form
        store={store}
        onSubmit={async (values) => {
          try {
            await api.request(
              `/me/businesses/${encodeURIComponent(businessId)}/operational-alerts`,
              operationalAlertsSchema,
              { method: 'PUT', body: values },
            );
            return undefined;
          } catch (error) {
            return mapSubmitError(error, { fields: ['enabled'] });
          }
        }}
        successMessage="Avisos salvos"
        submitLabel="Salvar avisos"
        pendingLabel="Salvando…"
      >
        <CheckboxField name="enabled" label="Receber os lembretes dos atendimentos da equipe" />
      </Form>
    </Card>
  );
}
