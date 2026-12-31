import { leadPreferenceOptionSchema, leadPreferenceSchema } from '@bora-marca/contracts';
import type { LeadPreferenceOption } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { z } from 'zod';

import { Form, SwitchField } from '../../components/form';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';

export function LeadCategoriesScreen({ businessId }: { readonly businessId: string }) {
  const path = `/businesses/${encodeURIComponent(businessId)}/lead-preferences`;
  const { resource, reload } = useResource(path, () =>
    api.request(path, z.array(leadPreferenceOptionSchema)),
  );
  return (
    <Screen>
      <Heading
        back
        title="Categorias que você recebe"
        info="Desligue uma categoria para parar de receber os pedidos abertos dela. Pedidos feitos direto ao seu negócio continuam chegando."
      />
      <ResourceView
        shape="cards"
        resource={resource}
        loading="Carregando as categorias…"
        onRetry={reload}
      >
        {(options) =>
          options.length === 0 ? (
            <Notice tone="info" title="Este negócio ainda não tem categorias de orçamento" />
          ) : (
            <Categories path={path} options={options} />
          )
        }
      </ResourceView>
    </Screen>
  );
}

function Categories({
  path,
  options,
}: {
  readonly path: string;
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
    <Form
      store={store}
      onSubmit={async (values) => {
        try {
          for (const [categorySlug, enabled] of Object.entries(values)) {
            if (saved.get(categorySlug) === enabled) continue;
            await api.request(path, leadPreferenceSchema, {
              method: 'POST',
              body: { categorySlug, enabled },
            });
            saved.set(categorySlug, enabled);
          }
          return undefined;
        } catch (error) {
          return mapSubmitError(error, { fields: [] });
        }
      }}
      successMessage="Categorias salvas"
      submitLabel="Salvar"
      pendingLabel="Salvando…"
    >
      {options.map((item) => (
        <SwitchField key={item.categorySlug} name={item.categorySlug} label={item.categoryName} />
      ))}
    </Form>
  );
}
