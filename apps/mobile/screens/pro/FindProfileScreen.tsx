import {
  type BusinessSuggestions,
  businessSuggestionsSchema,
  citySchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { View } from 'react-native';
import { z } from 'zod';

import { Form, TextField } from '../../components/form';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { Screen } from '../../components/Screen';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { theme } from '../../lib/theme';
import { Suggestions } from './Suggestions';

const schema = z.object({
  name: z.string().trim().min(3, 'Digite pelo menos 3 letras do nome.').max(120),
});

/** Procura o perfil que já existe, para reivindicar. */
export function FindProfileScreen() {
  const [found, setFound] = useState<BusinessSuggestions['items'] | null>(null);
  const [store] = useState(() =>
    createBitStore<z.infer<typeof schema>>({
      initialValues: { name: '' },
      validation: { resolver: zodResolver(schema) },
    }),
  );
  return (
    <Screen>
      <View style={{ gap: theme.space[5] }}>
        <Heading
          back
          title="Já estou na lista"
          lead="Procure pelo nome do seu negócio para assumir o perfil."
        />
        <Form
          store={store}
          onSubmit={async (values) => {
            try {
              const { items: cities } = await api.requestPage('/cities?limit=1', citySchema);
              const query = `name=${encodeURIComponent(values.name.trim())}&citySlug=${cities[0]?.slug ?? ''}`;
              const result = await api.request(
                `/me/business-suggestions?${query}`,
                businessSuggestionsSchema,
              );
              setFound(result.items);
              return undefined;
            } catch (error) {
              return mapSubmitError(error, { fields: ['name'] });
            }
          }}
          submitLabel="Procurar"
          pendingLabel="Procurando…"
        >
          <TextField name="name" label="Nome do negócio" />
        </Form>
        {found && found.length > 0 ? (
          <Suggestions
            title="Encontramos"
            items={found}
            note="Abra o seu e toque em “É o meu negócio”."
          />
        ) : null}
        {found && found.length === 0 ? (
          <Notice tone="info" title="Nenhum perfil com esse nome">
            Volte e use “Criar meu perfil”.
          </Notice>
        ) : null}
      </View>
    </Screen>
  );
}
