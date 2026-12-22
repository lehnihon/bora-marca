'use client';

import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { offerKindSchema, priceFilterSchema } from '@bora-marca/contracts';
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
import { neighborhoodFilterEnabled } from '../../lib/features';
import { searchHref } from './search-params';
import { UseMyLocation } from './UseMyLocation';

const ANY = 'any';
const schema = z.object({
  q: z
    .string()
    .trim()
    .max(80, 'Use no máximo 80 caracteres.')
    .refine((value) => value.length !== 1, 'Digite pelo menos 2 letras.'),
  category: z.string(),
  neighborhood: z.string(),
  offer: z.string(),
  price: z.string(),
});
type Values = z.infer<typeof schema>;

export function SearchFilters({
  city,
  q,
  category,
  neighborhood,
  offer,
  price,
  categoryOptions,
  neighborhoodOptions,
}: {
  readonly city: string;
  readonly q: string | undefined;
  readonly category: string | undefined;
  readonly neighborhood: string | undefined;
  readonly offer: string | undefined;
  readonly price: string | undefined;
  readonly categoryOptions: readonly FieldOption[];
  readonly neighborhoodOptions: readonly FieldOption[];
}) {
  const router = useRouter();
  const [store] = useState(() =>
    createBitStore<Values>({
      initialValues: {
        q: q ?? '',
        category: category ?? ANY,
        neighborhood: neighborhood ?? ANY,
        offer: offer ?? ANY,
        price: price ?? ANY,
      },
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
        offer: offerKindSchema.safeParse(values.offer).data,
        price: priceFilterSchema.safeParse(values.price).data,
      }),
    );
    return Promise.resolve(undefined);
  }

  return (
    <>
      {neighborhoodFilterEnabled ? (
        <UseMyLocation
          city={city}
          onFound={(slug) => {
            store.write.setField('neighborhood', slug);
          }}
        />
      ) : null}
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
        <SelectField
          name="offer"
          label="Tipo"
          optional
          options={[
            { value: ANY, label: 'Qualquer tipo' },
            { value: 'scheduled_service', label: 'Serviço com horário marcado' },
            { value: 'quote_service', label: 'Serviço sob orçamento' },
            { value: 'product', label: 'Produto a pronta entrega' },
            { value: 'preorder', label: 'Encomenda' },
          ]}
        />
        <SelectField
          name="price"
          label="Preço"
          optional
          options={[
            { value: ANY, label: 'Com ou sem preço' },
            { value: 'informed', label: 'Com preço de referência' },
            { value: 'on_request', label: 'Sob consulta' },
          ]}
        />
        {neighborhoodFilterEnabled ? (
          <ComboboxField
            name="neighborhood"
            label="Seu bairro"
            optional
            description="Mostra quem atende aí e coloca os mais próximos na frente."
            options={[{ value: ANY, label: 'Qualquer bairro' }, ...neighborhoodOptions]}
          />
        ) : null}
      </Form>
    </>
  );
}
