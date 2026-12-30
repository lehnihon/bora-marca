import {
  type BusinessTools,
  businessToolsSchema,
  managedBusinessSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { Text } from 'react-native';

import { Form, SwitchField } from '../../components/form';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { text } from '../../lib/theme';
import { Card } from '../../components/Card';

const FIELDS = ['booking', 'catalog', 'whatsapp'] as const;

/** O que o cliente pode fazer com este negócio (FR-CATALOG-015). */
export function ToolsForm({
  businessId,
  initial,
}: {
  readonly businessId: string;
  readonly initial: BusinessTools;
}) {
  const [store] = useState(() =>
    createBitStore<BusinessTools>({
      initialValues: initial,
      validation: { resolver: zodResolver(businessToolsSchema) },
    }),
  );
  return (
    <Card>
      <Text style={text.heading} accessibilityRole="header">
        O que o cliente pode fazer
      </Text>
      <Form
        store={store}
        successMessage="Ferramentas salvas"
        submitLabel="Salvar ferramentas"
        pendingLabel="Salvando…"
        onSubmit={async (values) => {
          try {
            const updated = await api.request(
              `/businesses/${businessId}/tools`,
              managedBusinessSchema,
              { method: 'PUT', body: values },
            );
            store.write.setValues(updated.tools, { rebase: true });
            return undefined;
          } catch (error) {
            return mapSubmitError(error, { fields: FIELDS, pathMap: {} });
          }
        }}
      >
        <SwitchField name="booking" label="Marcar horário" />
        <SwitchField name="catalog" label="Ver catálogo" />
        <SwitchField name="whatsapp" label="Falar no WhatsApp" />
      </Form>
    </Card>
  );
}
