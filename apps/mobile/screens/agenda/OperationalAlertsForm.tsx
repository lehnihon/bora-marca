import { operationalAlertsSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { View } from 'react-native';
import type { z } from 'zod';

import { CheckboxField, Form } from '../../components/form';
import { Notice } from '../../components/Notice';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { theme } from '../../lib/theme';

type Values = z.infer<typeof operationalAlertsSchema>;

/** Só aparece para quem a API permite escolher (`operationalAlerts` diferente de `null`). */
export function OperationalAlertsForm({
  businessId,
  enabled,
}: {
  readonly businessId: string;
  readonly enabled: boolean;
}) {
  const [saved, setSaved] = useState(false);
  const [store] = useState(() =>
    createBitStore<Values>({
      initialValues: { enabled },
      validation: { resolver: zodResolver(operationalAlertsSchema) },
    }),
  );
  return (
    <View style={{ gap: theme.space[3] }}>
      <Form
        store={store}
        onSubmit={async (values) => {
          setSaved(false);
          try {
            await api.request(
              `/me/businesses/${encodeURIComponent(businessId)}/operational-alerts`,
              operationalAlertsSchema,
              { method: 'PUT', body: values },
            );
            setSaved(true);
            return undefined;
          } catch (error) {
            return mapSubmitError(error, { fields: ['enabled'] });
          }
        }}
        submitLabel="Salvar avisos"
        pendingLabel="Salvando…"
      >
        <CheckboxField name="enabled" label="Receber os lembretes dos atendimentos da equipe" />
      </Form>
      {saved ? <Notice tone="success" live="polite" title="Avisos salvos" /> : null}
    </View>
  );
}
