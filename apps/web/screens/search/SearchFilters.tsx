'use client';

import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { z } from 'zod';

import {
  ComboboxField,
  type FieldOption,
  Form,
  SelectField,
  TextField,
} from '../../components/form';
import { searchHref } from './search-params';

const ANY = 'any';
const schema = z.object({
  q: z
    .string()
    .trim()
    .max(80, 'Use no máximo 80 caracteres.')
    .refine((value) => value.length !== 1, 'Digite pelo menos 2 letras.'),
  category: z.string(),
  neighborhood: z.string(),
});
type Values = z.infer<typeof schema>;

export function SearchFilters({
  city,
  q,
  category,
  neighborhood,
  categoryOptions,
  neighborhoodOptions,
}: {
  readonly city: string;
  readonly q: string | undefined;
  readonly category: string | undefined;
  readonly neighborhood: string | undefined;
  readonly categoryOptions: readonly FieldOption[];
  readonly neighborhoodOptions: readonly FieldOption[];
}) {
  const router = useRouter();
  const [store] = useState(() =>
    createBitStore<Values>({
      initialValues: { q: q ?? '', category: category ?? ANY, neighborhood: neighborhood ?? ANY },
      validation: { resolver: zodResolver(schema) },
    }),
  );
  const chosen = (value: string) => (value && value !== ANY ? value : undefined);

  function submit(values: Values) {
    router.push(
      searchHref({
        city,
        q: values.q.trim() || undefined,
        category: chosen(values.category),
        neighborhood: chosen(values.neighborhood),
      }),
    );
    return Promise.resolve(undefined);
  }

  return (
    <Form
      store={store}
      onSubmit={submit}
      aria-labelledby="search-title"
      submitLabel="Buscar"
      pendingLabel="Buscando…"
    >
      <TextField name="q" label="Nome, serviço ou produto" optional />
      <SelectField
        name="category"
        label="Serviço"
        optional
        options={[{ value: ANY, label: 'Todos os serviços' }, ...categoryOptions]}
      />
      <ComboboxField
        name="neighborhood"
        label="Seu bairro"
        optional
        description="Mostra quem atende aí e coloca os mais próximos na frente."
        options={[{ value: ANY, label: 'Qualquer bairro' }, ...neighborhoodOptions]}
      />
    </Form>
  );
}
