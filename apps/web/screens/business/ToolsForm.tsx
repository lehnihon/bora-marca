'use client';

import {
  type BusinessTools,
  businessToolsSchema,
  managedBusinessSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import { Form, SwitchField } from '../../components/form';
import { Notice } from '../../components/Notice';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';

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
    <section aria-labelledby="tools-title" className="flex flex-col gap-2">
      <h2 id="tools-title" className="font-brand text-sm font-semibold text-ink-secondary">
        O que o cliente pode fazer
      </h2>
      {saved ? <Notice tone="success" role="status" title="Ferramentas salvas" /> : null}
      <Form
        store={store}
        aria-labelledby="tools-title"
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
    </section>
  );
}
