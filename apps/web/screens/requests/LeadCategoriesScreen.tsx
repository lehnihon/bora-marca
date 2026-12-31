'use client';

import { leadPreferenceSchema, type LeadPreferenceOption } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { z } from 'zod';

import { Form, SwitchField } from '../../components/form';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { routes } from '../../lib/navigation';

export function LeadCategoriesScreen({
  businessId,
  options,
}: {
  readonly businessId: string;
  readonly options: readonly LeadPreferenceOption[];
}) {
  const [store] = useState(() =>
    createBitStore<Record<string, boolean>>({
      initialValues: Object.fromEntries(options.map((item) => [item.categorySlug, item.enabled])),
      validation: { resolver: zodResolver(z.record(z.string(), z.boolean())) },
    }),
  );
  const [saved] = useState(() => new Map(options.map((item) => [item.categorySlug, item.enabled])));
  return (
    <div className="flex max-w-md flex-col gap-4">
      <PageHeading
        back={`${routes.business}/${businessId}`}
        title="Categorias que você recebe"
        info="Desligue uma categoria para parar de receber os pedidos abertos dela. Pedidos feitos direto ao seu negócio continuam chegando."
      />
      {options.length === 0 ? (
        <p>Este negócio ainda não tem categorias de orçamento.</p>
      ) : (
        <Form
          store={store}
          aria-label="Categorias"
          submitLabel="Salvar"
          pendingLabel="Salvando…"
          successMessage="Categorias salvas"
          onSubmit={async (values) => {
            try {
              for (const [categorySlug, enabled] of Object.entries(values)) {
                if (saved.get(categorySlug) === enabled) continue;
                await api.request(
                  `/businesses/${businessId}/lead-preferences`,
                  leadPreferenceSchema,
                  { method: 'POST', body: { categorySlug, enabled } },
                );
                saved.set(categorySlug, enabled);
              }
              return undefined;
            } catch (error) {
              return mapSubmitError(error, { fields: [] });
            }
          }}
        >
          {options.map((item) => (
            <SwitchField
              key={item.categorySlug}
              name={item.categorySlug}
              label={item.categoryName}
            />
          ))}
        </Form>
      )}
    </div>
  );
}
