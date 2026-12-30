'use client';

import { type BusinessSuggestions, businessSuggestionsSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { z } from 'zod';

import { Form, TextField } from '../../components/form';
import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { Suggestions } from './Suggestions';

const schema = z.object({
  name: z.string().trim().min(3, 'Digite pelo menos 3 letras do nome.').max(120),
});

/** Procura o perfil que já existe, para reivindicar. */
export function FindProfileScreen({ citySlug }: { readonly citySlug: string }) {
  const [found, setFound] = useState<BusinessSuggestions['items'] | null>(null);
  const [store] = useState(() =>
    createBitStore<z.infer<typeof schema>>({
      initialValues: { name: '' },
      validation: { resolver: zodResolver(schema) },
    }),
  );

  async function submit(values: z.infer<typeof schema>) {
    try {
      const query = `name=${encodeURIComponent(values.name.trim())}&citySlug=${citySlug}`;
      const result = await api.request(
        `/me/business-suggestions?${query}`,
        businessSuggestionsSchema,
      );
      setFound(result.items);
      return undefined;
    } catch (error) {
      return mapSubmitError(error, { fields: ['name'] });
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        back="/business"
        id="find-title"
        title="Já estou na lista"
        lead="Procure pelo nome do seu negócio para assumir o perfil."
      />
      <Form
        store={store}
        onSubmit={submit}
        aria-labelledby="find-title"
        submitLabel="Procurar"
        pendingLabel="Procurando…"
      >
        <TextField name="name" label="Nome do negócio" />
      </Form>
      {found && found.length > 0 ? (
        <Suggestions
          title="Encontramos"
          note="Abra o seu e toque em “É o meu negócio”."
          items={found}
        />
      ) : null}
      {found && found.length === 0 ? (
        <Notice tone="info" title="Nenhum perfil com esse nome">
          Volte e use “Criar meu perfil”.
        </Notice>
      ) : null}
    </div>
  );
}
