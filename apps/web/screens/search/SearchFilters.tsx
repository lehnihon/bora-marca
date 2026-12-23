'use client';

import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { offerKindSchema, priceFilterSchema } from '@bora-marca/contracts';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { z } from 'zod';

import {
  AutocompleteField,
  ComboboxField,
  type FieldOption,
  Form,
  SelectField,
} from '../../components/form';
import { FilterIcon } from '../../components/icons';
import { cn } from '../../lib/cn';
import { readTerm } from '../../lib/category-options';
import { neighborhoodFilterEnabled } from '../../lib/features';
import { searchHref } from './search-params';
import { UseMyLocation } from './UseMyLocation';

const ANY = 'any';
const schema = z.object({
  term: z
    .string()
    .trim()
    .max(80, 'Use no máximo 80 caracteres.')
    .refine((value) => value.length !== 1, 'Digite pelo menos 2 letras.'),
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
  const [advanced, setAdvanced] = useState(Boolean(offer ?? price ?? neighborhood));
  const [store] = useState(() =>
    createBitStore<Values>({
      initialValues: {
        term: q ?? categoryOptions.find((option) => option.value === category)?.label ?? '',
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
        ...readTerm(values.term, categoryOptions),
        neighborhood: chosen(values.neighborhood),
        offer: offerKindSchema.safeParse(values.offer).data,
        price: priceFilterSchema.safeParse(values.price).data,
      }),
    );
    return Promise.resolve(undefined);
  }

  return (
    <>
      <Form
        store={store}
        onSubmit={submit}
        aria-labelledby="search-title"
        hideSubmit={!advanced}
        submitLabel="Buscar"
        pendingLabel="Buscando…"
      >
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <AutocompleteField
              name="term"
              label="Buscar item ou nome"
              labelHidden
              placeholder="Buscar ou escolher serviço"
              options={categoryOptions}
            />
          </div>
          <button
            type="button"
            aria-label="Filtros avançados"
            aria-expanded={advanced}
            aria-controls="advanced-filters"
            onClick={() => {
              setAdvanced(!advanced);
            }}
            className={cn(
              'flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
              advanced ? 'bg-brand-primary text-inverse' : 'bg-raised text-ink hover:bg-subtle',
            )}
          >
            <FilterIcon />
          </button>
        </div>
        <div id="advanced-filters" hidden={!advanced} className={advanced ? 'contents' : undefined}>
          {neighborhoodFilterEnabled ? (
            <UseMyLocation
              city={city}
              onFound={(slug) => {
                store.write.setField('neighborhood', slug);
              }}
            />
          ) : null}
          <SelectField
            name="offer"
            label="Tipo"
            optional
            options={[
              { value: ANY, label: 'Qualquer tipo' },
              { value: 'scheduled_service', label: 'Serviço com horário marcado' },
              { value: 'book', label: 'Marca horário' },
              { value: 'quote', label: 'Pede orçamento' },
              { value: 'order', label: 'Faz pedido' },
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
        </div>
      </Form>
    </>
  );
}
