import {
  type BusinessTools,
  businessToolsSchema,
  managedBusinessSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Form, SwitchField } from '../../components/form';
import { Notice } from '../../components/Notice';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { text, theme } from '../../lib/theme';

const FIELDS = ['booking', 'catalog', 'whatsapp'] as const;

/** O que o cliente pode fazer com este negócio (FR-CATALOG-015). */
export function ToolsForm({
  businessId,
  initial,
}: {
  readonly businessId: string;
  readonly initial: BusinessTools;
}) {
  const [saved, setSaved] = useState(false);
  const [store] = useState(() =>
    createBitStore<BusinessTools>({
      initialValues: initial,
      validation: { resolver: zodResolver(businessToolsSchema) },
    }),
  );
  return (
    <View style={{ gap: theme.space[3] }}>
      <Text style={text.heading} accessibilityRole="header">
        O que o cliente pode fazer
      </Text>
      {saved ? <Notice tone="success" live="polite" title="Ferramentas salvas" /> : null}
      <Form
        store={store}
        submitLabel="Salvar ferramentas"
        pendingLabel="Salvando…"
        onSubmit={async (values) => {
          setSaved(false);
          try {
            const updated = await api.request(
              `/businesses/${businessId}/tools`,
              managedBusinessSchema,
              { method: 'PUT', body: values },
            );
            store.write.setValues(updated.tools, { rebase: true });
            setSaved(true);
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
    </View>
  );
}
